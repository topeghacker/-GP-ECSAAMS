import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AUDIT_LOG_SCHEMA_NAME, AuditLogDocument } from '../database/schemas/audit-logs.schema';
import { EXAMINATION_SCHEMA_NAME, ExaminationDocument } from '../database/schemas/examinations.schema';
import { EXAM_SCRIPT_SCHEMA_NAME, ExamScriptDocument } from '../database/schemas/exam-scripts.schema';
import { MARKING_ASSIGNMENT_SCHEMA_NAME, MarkingAssignmentDocument } from '../database/schemas/marking-assignments.schema';
import { MARK_SCHEMA_NAME, MarkDocument } from '../database/schemas/marks.schema';
import { MODERATION_CASE_SCHEMA_NAME, ModerationCaseDocument } from '../database/schemas/moderation-cases.schema';
import { SUBJECT_SCHEMA_NAME, SubjectDocument } from '../database/schemas/subjects.schema';
import { ScriptStatus } from '../exam-scripts/lifecycle-state-machine';

export interface AssessmentScriptContext extends ExamScriptDocument {
  examination: {
    maxMarks: number;
  };
}

@Injectable()
export class AssessmentRepository {
  constructor(
    @InjectModel(MARKING_ASSIGNMENT_SCHEMA_NAME) private readonly assignmentModel: Model<MarkingAssignmentDocument>,
    @InjectModel(EXAM_SCRIPT_SCHEMA_NAME) private readonly scriptModel: Model<ExamScriptDocument>,
    @InjectModel(EXAMINATION_SCHEMA_NAME) private readonly examinationModel: Model<ExaminationDocument>,
    @InjectModel(SUBJECT_SCHEMA_NAME) private readonly subjectModel: Model<SubjectDocument>,
    @InjectModel(MARK_SCHEMA_NAME) private readonly markModel: Model<MarkDocument>,
    @InjectModel(MODERATION_CASE_SCHEMA_NAME) private readonly moderationCaseModel: Model<ModerationCaseDocument>,
    @InjectModel(AUDIT_LOG_SCHEMA_NAME) private readonly auditLogModel: Model<AuditLogDocument>,
  ) {}

  async createAssignments(scriptIds: string[], markerAId: string, markerBId: string) {
    const assignedAt = new Date();
    const operations = scriptIds.flatMap((scriptId) => [
      {
        updateOne: {
          filter: { scriptId, role: 'MarkerA' },
          update: { $set: { scriptId, markerId: markerAId, role: 'MarkerA', status: 'Assigned', assignedAt, completedAt: undefined } },
          upsert: true,
        },
      },
      {
        updateOne: {
          filter: { scriptId, role: 'MarkerB' },
          update: { $set: { scriptId, markerId: markerBId, role: 'MarkerB', status: 'Assigned', assignedAt, completedAt: undefined } },
          upsert: true,
        },
      },
    ]);

    await this.assignmentModel.bulkWrite(operations);
    return this.assignmentModel.find({ scriptId: { $in: scriptIds } }).lean().exec();
  }

  async getAssignmentsForMarker(markerId: string) {
    return this.assignmentModel.find({ markerId }).sort({ assignedAt: 1 }).lean().exec();
  }

  async findAssignment(scriptId: string, markerId: string) {
    return this.assignmentModel.findOne({ scriptId, markerId }).lean().exec();
  }

  async findScriptContext(scriptId: string): Promise<AssessmentScriptContext | null> {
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
      ...script,
      examination: {
        maxMarks: subject?.maxMarks ?? 100,
      },
    };
  }

  async upsertMark(mark: MarkDocument) {
    await this.markModel.updateOne(
      { scriptId: mark.scriptId, markerRole: mark.markerRole },
      { $set: mark },
      { upsert: true },
    );

    return this.markModel.findOne({ scriptId: mark.scriptId, markerRole: mark.markerRole }).select('+markerId').lean().exec();
  }

  async markAssignmentCompleted(scriptId: string, markerId: string) {
    await this.assignmentModel.updateOne(
      { scriptId, markerId },
      { $set: { status: 'Completed', completedAt: new Date() } },
    );
  }

  async getMarksForScript(scriptId: string) {
    return this.markModel.find({ scriptId }).select('+markerId').lean().exec();
  }

  async updateScriptMarked(scriptId: string) {
    const script = await this.scriptModel.findOne({ scriptId }).exec();
    if (!script) {
      return null;
    }

    if (script.status !== ScriptStatus.Marked) {
      script.status = ScriptStatus.Marked;
      script.markedAt = new Date();
      script.chainOfCustody.push({
        status: ScriptStatus.Marked,
        changedBy: 'system',
        timestamp: script.markedAt,
        notes: 'Double-blind marking completed.',
      });
      await script.save();
    }

    return script.toObject();
  }

  async getModerationCases(filters: { status?: string; subject?: string }) {
    const query: Record<string, unknown> = {};
    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.subject) {
      query.subject = filters.subject;
    }

    return this.moderationCaseModel.find(query).sort({ createdAt: -1 }).lean().exec();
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
