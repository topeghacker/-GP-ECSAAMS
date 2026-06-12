import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AUDIT_LOG_SCHEMA_NAME, AuditLogDocument } from '../database/schemas/audit-logs.schema';
import { EXAM_SCRIPT_SCHEMA_NAME, ExamScriptDocument } from '../database/schemas/exam-scripts.schema';
import { MARK_SCHEMA_NAME, MarkDocument } from '../database/schemas/marks.schema';
import { MODERATION_CASE_SCHEMA_NAME, ModerationCaseDocument } from '../database/schemas/moderation-cases.schema';
import { NOTIFICATION_SCHEMA_NAME, NotificationDocument } from '../database/schemas/notifications.schema';
import { SUBJECT_SCHEMA_NAME, SubjectDocument } from '../database/schemas/subjects.schema';
import { SYSTEM_CONFIGURATION_SCHEMA_NAME, SystemConfigurationDocument } from '../database/schemas/system-configurations.schema';
import { ScriptStatus } from '../exam-scripts/lifecycle-state-machine';
import { CreateModerationCaseDto } from './dto/create-moderation-case.dto';
import { ModerationQueryDto } from './dto/moderation-query.dto';

@Injectable()
export class ModerationRepository {
  constructor(
    @InjectModel(MODERATION_CASE_SCHEMA_NAME) private readonly moderationCaseModel: Model<ModerationCaseDocument>,
    @InjectModel(SYSTEM_CONFIGURATION_SCHEMA_NAME) private readonly configurationModel: Model<SystemConfigurationDocument>,
    @InjectModel(EXAM_SCRIPT_SCHEMA_NAME) private readonly scriptModel: Model<ExamScriptDocument>,
    @InjectModel(SUBJECT_SCHEMA_NAME) private readonly subjectModel: Model<SubjectDocument>,
    @InjectModel(MARK_SCHEMA_NAME) private readonly markModel: Model<MarkDocument>,
    @InjectModel(NOTIFICATION_SCHEMA_NAME) private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(AUDIT_LOG_SCHEMA_NAME) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async getScriptContext(scriptId: string) {
    const script = await this.scriptModel.findOne({ scriptId }).lean().exec();
    if (!script) {
      return null;
    }

    const subject = await this.subjectModel
      .findOne({
        $or: [{ code: script.subject }, { name: script.subject }],
      })
      .lean()
      .exec();

    return {
      script,
      maxMarks: subject?.maxMarks ?? 100,
    };
  }

  async getThresholdPercentage(subject: string) {
    const [subjectConfig, defaultConfig] = await Promise.all([
      this.configurationModel.findOne({ key: `assessment.varianceThreshold.subject.${subject}` }).lean().exec(),
      this.configurationModel.findOne({ key: 'assessment.varianceThreshold.defaultPercentage' }).lean().exec(),
    ]);

    const rawValue = subjectConfig?.value ?? defaultConfig?.value ?? 10;
    return typeof rawValue === 'number' ? rawValue : Number(rawValue);
  }

  async findCaseByScriptId(scriptId: string) {
    return this.moderationCaseModel.findOne({ scriptId }).lean().exec();
  }

  async findCaseById(caseId: string) {
    return this.moderationCaseModel.findById(caseId).exec();
  }

  async createModerationCase(payload: CreateModerationCaseDto) {
    return this.moderationCaseModel.create({
      ...payload,
      status: 'Pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  async listCases(filters: ModerationQueryDto | { status?: string; subject?: string }) {
    const query: Record<string, unknown> = {};

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.subject) {
      query.subject = filters.subject;
    }

    if ('fromDate' in filters && (filters.fromDate || filters.toDate)) {
      query.createdAt = {};
      if (filters.fromDate) {
        (query.createdAt as Record<string, unknown>).$gte = new Date(filters.fromDate);
      }
      if (filters.toDate) {
        (query.createdAt as Record<string, unknown>).$lte = new Date(filters.toDate);
      }
    }

    const page = 'page' in filters ? filters.page ?? 1 : 1;
    const limit = 'limit' in filters ? filters.limit ?? 100 : 100;
    const skip = (page - 1) * limit;

    return this.moderationCaseModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean().exec();
  }

  async saveCase(caseDocument: Awaited<ReturnType<ModerationRepository['findCaseById']>>) {
    if (!caseDocument) {
      return null;
    }

    await caseDocument.save();
    return caseDocument.toObject();
  }

  async upsertFinalMark(payload: MarkDocument) {
    await this.markModel.updateOne(
      { scriptId: payload.scriptId, markerRole: payload.markerRole },
      { $set: payload },
      { upsert: true },
    );
  }

  async markScriptModerated(scriptId: string, moderatorId: string) {
    const script = await this.scriptModel.findOne({ scriptId }).exec();
    if (!script) {
      return null;
    }

    script.status = ScriptStatus.Moderated;
    script.moderatedAt = new Date();
    script.chainOfCustody.push({
      status: ScriptStatus.Moderated,
      changedBy: moderatorId,
      timestamp: script.moderatedAt,
      notes: 'Moderation completed and final score recorded.',
    });
    await script.save();
    return script.toObject();
  }

  async getMarksForScripts(scriptIds: string[]) {
    return this.markModel.find({ scriptId: { $in: scriptIds }, markerRole: { $in: ['MarkerA', 'MarkerB'] } }).select('+markerId').lean().exec();
  }

  async createNotification(userId: string, title: string, message: string, data: Record<string, unknown>) {
    await this.notificationModel.create({
      userId,
      type: 'moderation-case',
      channel: 'in-app',
      title,
      message,
      data,
      status: 'queued',
      createdAt: new Date(),
    });
  }

  async createAuditLog(payload: {
    userId?: string;
    entity: string;
    entityId: string;
    action: string;
    metadata?: Record<string, unknown>;
  }) {
    await this.auditLogModel.create({
      ...payload,
      timestamp: new Date(),
    });
  }
}
