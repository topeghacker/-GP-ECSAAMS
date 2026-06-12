import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { domainEventEmitter } from '../common/domain-events';
import { MarkDocument } from '../database/schemas/marks.schema';
import { CreateModerationCaseDto } from './dto/create-moderation-case.dto';
import { ModerationQueryDto } from './dto/moderation-query.dto';
import { ModerationResolutionType, ResolveModerationDto } from './dto/resolve-moderation.dto';
import { ModerationRepository } from './moderation.repository';
import { varianceAnalyzer } from './variance-analyzer';

@Injectable()
export class ModerationService {
  constructor(private readonly repository: ModerationRepository) {}

  async analyzeVariance(scriptId: string, markerAScore: number, markerBScore: number, subject: string) {
    const scriptContext = await this.repository.getScriptContext(scriptId);
    if (!scriptContext) {
      throw new NotFoundException(`Script ${scriptId} was not found for variance analysis.`);
    }

    const thresholdPercentage = await this.repository.getThresholdPercentage(subject);
    const report = varianceAnalyzer.analyze({
      scriptId,
      subject,
      markerAScore,
      markerBScore,
      maxMarks: scriptContext.maxMarks,
      thresholdPercentage,
    });

    if (report.requiresModeration) {
      await this.createModerationCase({
        scriptId,
        examinationId: scriptContext.script.examinationId,
        subject,
        variance: report.absoluteDifference,
        percentageDifference: report.percentageDifference,
        markerAScore,
        markerBScore,
        threshold: report.threshold,
        thresholdPercentage: report.thresholdPercentage,
      });
    }

    return report;
  }

  async createModerationCase(data: CreateModerationCaseDto) {
    const existing = await this.repository.findCaseByScriptId(data.scriptId);
    if (existing && existing.status !== 'Resolved') {
      return existing;
    }

    const coordinatorId = data.coordinatorId ?? 'assessment-coordinator';
    const created = await this.repository.createModerationCase({
      ...data,
      coordinatorId,
    });

    await this.repository.createNotification(
      coordinatorId,
      'Moderation required',
      `Script ${data.scriptId} exceeded the variance threshold for ${data.subject}.`,
      { scriptId: data.scriptId, variance: data.variance, subject: data.subject },
    );
    await this.repository.createAuditLog({
      userId: coordinatorId,
      entity: 'ModerationCase',
      entityId: String(created._id),
      action: 'moderation-case-created',
      metadata: { scriptId: data.scriptId, subject: data.subject },
    });
    domainEventEmitter.emit('moderation.case.created', { caseId: String(created._id), scriptId: data.scriptId, subject: data.subject });

    return created.toObject();
  }

  async getModerationDashboard(coordinatorId: string) {
    const cases = await this.repository.listCases({});
    const casesBySubject = cases.reduce<Record<string, number>>((accumulator, item) => {
      accumulator[item.subject] = (accumulator[item.subject] ?? 0) + 1;
      return accumulator;
    }, {});

    const averageVarianceBySubject = Object.entries(
      cases.reduce<Record<string, { total: number; count: number }>>((accumulator, item) => {
        const current = accumulator[item.subject] ?? { total: 0, count: 0 };
        current.total += item.percentageDifference;
        current.count += 1;
        accumulator[item.subject] = current;
        return accumulator;
      }, {}),
    ).map(([subject, value]) => ({
      subject,
      averageVariance: Number((value.total / value.count).toFixed(2)),
    }));

    const resolvedCases = cases.filter((item) => item.status === 'Resolved').length;
    const pendingOver48Hours = cases.filter(
      (item) => item.status !== 'Resolved' && Date.now() - new Date(item.createdAt).getTime() > 48 * 60 * 60 * 1000,
    ).length;

    await this.repository.createAuditLog({
      userId: coordinatorId,
      entity: 'ModerationDashboard',
      entityId: coordinatorId,
      action: 'dashboard-accessed',
      metadata: { visibleCases: cases.length },
    });

    return {
      totalFlaggedCases: cases.length,
      casesBySubject,
      averageVarianceBySubject,
      resolutionRate: cases.length === 0 ? 0 : Number(((resolvedCases / cases.length) * 100).toFixed(2)),
      pendingOver48Hours,
    };
  }

  async assignModerator(caseId: string, moderatorId: string) {
    const moderationCase = await this.getCaseDocumentOrThrow(caseId);
    moderationCase.moderatorId = moderatorId;
    moderationCase.status = 'InReview';
    moderationCase.updatedAt = new Date();

    const updated = await this.repository.saveCase(moderationCase);
    await this.repository.createAuditLog({
      userId: moderatorId,
      entity: 'ModerationCase',
      entityId: caseId,
      action: 'moderator-assigned',
      metadata: { moderatorId },
    });
    domainEventEmitter.emit('moderation.case.assigned', { caseId, moderatorId });

    return updated;
  }

  async resolveCase(caseId: string, resolution: ResolveModerationDto | { resolutionType: string; moderatorId: string; finalScore?: number; notes?: string }) {
    const moderationCase = await this.getCaseDocumentOrThrow(caseId);
    const resolutionType = resolution.resolutionType as ModerationResolutionType;

    let finalScore: number;
    switch (resolutionType) {
      case ModerationResolutionType.AcceptMarkerA:
        finalScore = moderationCase.markerAScore;
        break;
      case ModerationResolutionType.AcceptMarkerB:
        finalScore = moderationCase.markerBScore;
        break;
      case ModerationResolutionType.UseAverage:
        finalScore = Number((((moderationCase.markerAScore + moderationCase.markerBScore) / 2) as number).toFixed(2));
        break;
      case ModerationResolutionType.ThirdMark:
        if (resolution.finalScore === undefined) {
          throw new BadRequestException('A finalScore is required when resolving moderation with a third mark.');
        }
        finalScore = resolution.finalScore;
        break;
      default:
        throw new BadRequestException(`Unsupported moderation resolution type: ${resolution.resolutionType}`);
    }

    moderationCase.status = 'Resolved';
    moderationCase.moderatorId = resolution.moderatorId;
    moderationCase.finalScore = finalScore;
    moderationCase.resolutionType = resolutionType;
    moderationCase.resolution = resolution.notes ?? resolutionType;
    moderationCase.resolvedAt = new Date();
    moderationCase.updatedAt = moderationCase.resolvedAt;

    const finalMark: MarkDocument = {
      scriptId: moderationCase.scriptId,
      examNumber: 'MODERATED',
      subject: moderationCase.subject,
      markerRole: 'Final',
      rawScore: finalScore,
      adjustedScore: finalScore,
      maxMarks: 100,
      feedback: resolution.notes,
      submittedAt: moderationCase.resolvedAt,
      markerId: resolution.moderatorId,
    };

    await this.repository.upsertFinalMark(finalMark);
    await this.repository.markScriptModerated(moderationCase.scriptId, resolution.moderatorId);
    const updated = await this.repository.saveCase(moderationCase);
    await this.repository.createAuditLog({
      userId: resolution.moderatorId,
      entity: 'ModerationCase',
      entityId: caseId,
      action: 'case-resolved',
      metadata: { resolutionType, finalScore },
    });
    domainEventEmitter.emit('moderation.case.resolved', { caseId, finalScore, resolutionType });

    return updated;
  }

  async getVarianceAnalytics(filters: ModerationQueryDto) {
    const cases = await this.repository.listCases(filters);
    const meanVariancePerSubject = Object.entries(
      cases.reduce<Record<string, { total: number; count: number }>>((accumulator, item) => {
        const current = accumulator[item.subject] ?? { total: 0, count: 0 };
        current.total += item.percentageDifference;
        current.count += 1;
        accumulator[item.subject] = current;
        return accumulator;
      }, {}),
    ).map(([subject, stats]) => ({
      subject,
      meanVariance: Number((stats.total / stats.count).toFixed(2)),
    }));

    const histogram = [0, 5, 10, 15, 20, 25, 100].slice(0, -1).map((start, index, all) => {
      const end = [5, 10, 15, 20, 25, 100][index];
      return {
        range: `${start}-${end}%`,
        count: cases.filter((item) => item.percentageDifference >= start && item.percentageDifference < end).length,
      };
    });

    const marks = await this.repository.getMarksForScripts(cases.map((item) => item.scriptId));
    const caseByScript = new Map(cases.map((item) => [item.scriptId, item]));
    const markers = Object.entries(
      marks.reduce<Record<string, { totalVariance: number; count: number }>>((accumulator, mark) => {
        const linkedCase = caseByScript.get(mark.scriptId);
        if (!linkedCase) {
          return accumulator;
        }
        const current = accumulator[mark.markerId] ?? { totalVariance: 0, count: 0 };
        current.totalVariance += linkedCase.percentageDifference;
        current.count += 1;
        accumulator[mark.markerId] = current;
        return accumulator;
      }, {}),
    )
      .map(([markerId, value]) => ({
        markerCode: this.hashMarkerId(markerId),
        averageVariance: Number((value.totalVariance / value.count).toFixed(2)),
        cases: value.count,
      }))
      .sort((left, right) => right.averageVariance - left.averageVariance)
      .slice(0, 10);

    const trendOverTime = Object.entries(
      cases.reduce<Record<string, { total: number; count: number }>>((accumulator, item) => {
        const day = new Date(item.createdAt).toISOString().slice(0, 10);
        const current = accumulator[day] ?? { total: 0, count: 0 };
        current.total += item.percentageDifference;
        current.count += 1;
        accumulator[day] = current;
        return accumulator;
      }, {}),
    ).map(([date, value]) => ({
      date,
      averageVariance: Number((value.total / value.count).toFixed(2)),
    }));

    return {
      meanVariancePerSubject,
      varianceDistributionHistogram: histogram,
      mostDiscrepantMarkers: markers,
      trendOverTime,
    };
  }

  async getCases(filters: { status?: string; subject?: string }) {
    return this.repository.listCases(filters);
  }

  async getCase(caseId: string) {
    const moderationCase = await this.repository.findCaseById(caseId);
    if (!moderationCase) {
      throw new NotFoundException(`Moderation case ${caseId} was not found.`);
    }

    return moderationCase.toObject();
  }

  private async getCaseDocumentOrThrow(caseId: string) {
    const moderationCase = await this.repository.findCaseById(caseId);
    if (!moderationCase) {
      throw new NotFoundException(`Moderation case ${caseId} was not found.`);
    }

    return moderationCase;
  }

  private hashMarkerId(markerId: string) {
    return `MKR-${createHash('sha256').update(markerId).digest('hex').slice(0, 8).toUpperCase()}`;
  }
}
