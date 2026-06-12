import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AUDIT_LOG_SCHEMA_NAME, AuditLogDocument } from '../database/schemas/audit-logs.schema';
import { EXAMINATION_SCHEMA_NAME, ExaminationDocument } from '../database/schemas/examinations.schema';
import { EXAM_SCRIPT_SCHEMA_NAME, ExamScriptDocument, ExamScriptModelDocument } from '../database/schemas/exam-scripts.schema';
import { NOTIFICATION_SCHEMA_NAME, NotificationDocument } from '../database/schemas/notifications.schema';
import { SUBJECT_SCHEMA_NAME, SubjectDocument } from '../database/schemas/subjects.schema';
import { ScriptQueryDto } from './dto/script-query.dto';
import { ScriptStatus } from './lifecycle-state-machine';

export interface PaginatedScriptsResult {
  items: ExamScriptDocument[];
  total: number;
  page: number;
  limit: number;
  stats: Record<string, number>;
}

@Injectable()
export class ExamScriptsRepository {
  constructor(
    @InjectModel(EXAM_SCRIPT_SCHEMA_NAME) private readonly scriptModel: Model<ExamScriptDocument>,
    @InjectModel(EXAMINATION_SCHEMA_NAME) private readonly examinationModel: Model<ExaminationDocument>,
    @InjectModel(SUBJECT_SCHEMA_NAME) private readonly subjectModel: Model<SubjectDocument>,
    @InjectModel(NOTIFICATION_SCHEMA_NAME) private readonly notificationModel: Model<NotificationDocument>,
    @InjectModel(AUDIT_LOG_SCHEMA_NAME) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async findExamination(examinationId: string) {
    return this.examinationModel.findById(examinationId).lean().exec();
  }

  async findSubjectMaxMarks(subject: string): Promise<number> {
    const subjectRecord = await this.subjectModel
      .findOne({
        $or: [{ code: subject }, { name: subject }],
      })
      .lean()
      .exec();

    return subjectRecord?.maxMarks ?? 100;
  }

  async getNextSequenceForYear(year: number): Promise<number> {
    const latest = await this.scriptModel.findOne({ year }).sort({ sequenceNumber: -1 }).lean().exec();
    return latest?.sequenceNumber ?? 0;
  }

  async createMany(scripts: ExamScriptDocument[]) {
    const created = await this.scriptModel.insertMany(scripts, { ordered: true });
    return created.map((script) => script.toObject());
  }

  async findByScriptIds(scriptIds: string[]) {
    return this.scriptModel.find({ scriptId: { $in: scriptIds } }).exec();
  }

  async findByScriptId(scriptId: string): Promise<ExamScriptModelDocument | null> {
    return this.scriptModel.findOne({ scriptId }).exec();
  }

  async save(script: ExamScriptModelDocument) {
    await script.save();
    return script.toObject();
  }

  async findManyByExamination(examinationId: string) {
    return this.scriptModel.find({ examinationId }).lean().exec();
  }

  async getScriptsByExamination(examinationId: string, filters: ScriptQueryDto): Promise<PaginatedScriptsResult> {
    const query: Record<string, unknown> = { examinationId };

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.search) {
      query.$or = [{ scriptId: { $regex: filters.search, $options: 'i' } }, { examNumber: { $regex: filters.search, $options: 'i' } }];
    }

    if (filters.fromDate || filters.toDate) {
      query.createdAt = {};
      if (filters.fromDate) {
        (query.createdAt as Record<string, unknown>).$gte = new Date(filters.fromDate);
      }
      if (filters.toDate) {
        (query.createdAt as Record<string, unknown>).$lte = new Date(filters.toDate);
      }
    }

    const page = filters.page ?? 1;
    const limit = filters.limit ?? 25;
    const skip = (page - 1) * limit;

    const [items, total, stats] = await Promise.all([
      this.scriptModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean().exec(),
      this.scriptModel.countDocuments(query).exec(),
      this.scriptModel.aggregate<{ _id: string; count: number }>([
        { $match: { examinationId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    return {
      items,
      total,
      page,
      limit,
      stats: stats.reduce<Record<string, number>>((accumulator, item) => {
        accumulator[item._id] = item.count;
        return accumulator;
      }, {}),
    };
  }

  async getDashboardOverview(filters: Pick<ScriptQueryDto, 'status' | 'fromDate' | 'toDate'> = {}) {
    const query: Record<string, unknown> = {};

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.fromDate || filters.toDate) {
      query.createdAt = {};
      if (filters.fromDate) {
        (query.createdAt as Record<string, unknown>).$gte = new Date(filters.fromDate);
      }
      if (filters.toDate) {
        (query.createdAt as Record<string, unknown>).$lte = new Date(filters.toDate);
      }
    }

    const [stats, missingScripts] = await Promise.all([
      this.scriptModel.aggregate<{ _id: string; count: number }>([
        { $match: query },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.scriptModel.find({ ...query, status: ScriptStatus.Missing }).sort({ updatedAt: -1 }).limit(20).lean().exec(),
    ]);

    return {
      totals: stats.reduce<Record<string, number>>((accumulator, item) => {
        accumulator[item._id] = item.count;
        return accumulator;
      }, {}),
      missingScripts,
    };
  }

  async createNotification(userId: string, title: string, message: string, data: Record<string, unknown>) {
    await this.notificationModel.create({
      userId,
      type: 'assessment-alert',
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
    previousValue?: Record<string, unknown>;
    newValue?: Record<string, unknown>;
    metadata?: Record<string, unknown>;
  }) {
    await this.auditLogModel.create({
      ...payload,
      timestamp: new Date(),
    });
  }
}
