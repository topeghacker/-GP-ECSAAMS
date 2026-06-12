import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { domainEventEmitter } from '../common/domain-events';
import { MarkDocument } from '../database/schemas/marks.schema';
import { ModerationService } from '../moderation/moderation.service';
import { AnonymizationService } from './anonymization.service';
import { AssessmentRepository } from './assessment.repository';
import { AssignMarkerDto } from './dto/assign-marker.dto';
import { MarkingQueueDto } from './dto/marking-queue.dto';

@Injectable()
export class AssessmentService {
  constructor(
    private readonly repository: AssessmentRepository,
    private readonly anonymizationService: AnonymizationService,
    private readonly markingAssignmentService: MarkingAssignmentService,
    private readonly moderationService: ModerationService,
  ) {}

  async assignMarkers(scriptIds: string[], markerAId: string, markerBId: string) {
    if (markerAId === markerBId) {
      throw new ForbiddenException('Double-blind marking requires two distinct markers.');
    }

    const assignments = await this.markingAssignmentService.assignScripts({ scriptIds, markerAId, markerBId } as AssignMarkerDto);

    await Promise.all(
      scriptIds.map((scriptId) =>
        this.repository.createAuditLog({
          userId: 'system',
          entity: 'MarkingAssignment',
          entityId: scriptId,
          action: 'markers-assigned',
          metadata: { markerAId, markerBId },
        }),
      ),
    );

    return assignments;
  }

  async getMarkerQueue(markerId: string): Promise<MarkingQueueDto[]> {
    const assignments = await this.repository.getAssignmentsForMarker(markerId);
    const total = assignments.length;
    const completed = assignments.filter((assignment) => assignment.status === 'Completed').length;

    const queue = await Promise.all(
      assignments.map(async (assignment) => {
        const script = await this.repository.findScriptContext(assignment.scriptId);
        if (!script) {
          throw new NotFoundException(`Assigned script ${assignment.scriptId} was not found.`);
        }

        const anonymousScript = this.anonymizationService.anonymizeForMarker(script);
        return {
          ...anonymousScript,
          assignmentRole: assignment.role,
          assignmentStatus: assignment.status,
          progress: `${completed} of ${total} scripts marked`,
        } as MarkingQueueDto;
      }),
    );

    await this.repository.createAuditLog({
      userId: markerId,
      entity: 'AssessmentQueue',
      entityId: markerId,
      action: 'queue-accessed',
      metadata: { queuedScripts: total },
    });

    return queue;
  }

  async getAnonymousScript(scriptId: string, markerId: string) {
    await this.ensureAssigned(scriptId, markerId);
    const script = await this.repository.findScriptContext(scriptId);
    if (!script) {
      throw new NotFoundException(`Script ${scriptId} was not found.`);
    }

    await this.repository.createAuditLog({
      userId: markerId,
      entity: 'ExamScript',
      entityId: scriptId,
      action: 'anonymous-script-accessed',
      metadata: { markerId },
    });

    return this.anonymizationService.anonymizeForMarker(script);
  }

  async submitMarks(scriptId: string, markerId: string, marks: number, feedback?: string) {
    const assignment = await this.ensureAssigned(scriptId, markerId);
    const script = await this.repository.findScriptContext(scriptId);
    if (!script) {
      throw new NotFoundException(`Script ${scriptId} was not found.`);
    }

    if (marks < 0 || marks > script.examination.maxMarks) {
      throw new ForbiddenException(`Marks must be between 0 and ${script.examination.maxMarks}.`);
    }

    const mark: MarkDocument = {
      scriptId,
      examNumber: script.examNumber ?? 'UNASSIGNED',
      subject: script.subject,
      markerRole: assignment.role,
      rawScore: marks,
      maxMarks: script.examination.maxMarks,
      feedback,
      submittedAt: new Date(),
      markerId,
    };

    await this.repository.upsertMark(mark);
    await this.repository.markAssignmentCompleted(scriptId, markerId);
    await this.repository.createAuditLog({
      userId: markerId,
      entity: 'Mark',
      entityId: scriptId,
      action: 'marks-submitted',
      metadata: { markerRole: assignment.role, marks },
    });

    const allMarks = await this.repository.getMarksForScript(scriptId);
    const hasMarkerA = allMarks.some((entry) => entry.markerRole === 'MarkerA');
    const hasMarkerB = allMarks.some((entry) => entry.markerRole === 'MarkerB');

    let varianceReport: Awaited<ReturnType<AssessmentService['calculateVariance']>> | null = null;
    if (hasMarkerA && hasMarkerB) {
      await this.repository.updateScriptMarked(scriptId);
      varianceReport = await this.calculateVariance(scriptId);
      domainEventEmitter.emit('assessment.double-blind.completed', { scriptId, markerA: hasMarkerA, markerB: hasMarkerB });
    }

    return {
      submitted: true,
      moderationTriggered: Boolean(varianceReport?.requiresModeration),
      varianceReport,
    };
  }

  async calculateVariance(scriptId: string) {
    const marks = await this.repository.getMarksForScript(scriptId);
    const markerAScore = marks.find((entry) => entry.markerRole === 'MarkerA')?.rawScore;
    const markerBScore = marks.find((entry) => entry.markerRole === 'MarkerB')?.rawScore;
    const script = await this.repository.findScriptContext(scriptId);

    if (markerAScore === undefined || markerBScore === undefined || !script) {
      throw new NotFoundException(`Both double-blind marks are required before calculating variance for ${scriptId}.`);
    }

    return this.moderationService.analyzeVariance(scriptId, markerAScore, markerBScore, script.subject);
  }

  async getModerationCases(coordinatorId: string, filters: { status?: string; subject?: string }) {
    await this.repository.createAuditLog({
      userId: coordinatorId,
      entity: 'ModerationCase',
      entityId: coordinatorId,
      action: 'moderation-cases-accessed',
      metadata: filters,
    });

    return this.moderationService.getCases(filters);
  }

  async resolveModeration(caseId: string, finalScore: number | undefined, resolution: string, moderatorId: string) {
    const result = await this.moderationService.resolveCase(caseId, {
      moderatorId,
      resolutionType: resolution,
      finalScore,
      notes: resolution,
    });

    await this.repository.createAuditLog({
      userId: moderatorId,
      entity: 'ModerationCase',
      entityId: caseId,
      action: 'moderation-resolved',
      metadata: { resolution, finalScore },
    });

    return result;
  }

  private async ensureAssigned(scriptId: string, markerId: string) {
    const assignment = await this.markingAssignmentService.getAssignment(scriptId, markerId);
    if (!assignment) {
      throw new ForbiddenException(`Marker ${markerId} is not assigned to script ${scriptId}.`);
    }

    return assignment;
  }
}

import { MarkingAssignmentService } from './marking-assignment.service';
