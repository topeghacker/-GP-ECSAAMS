import { HydratedDocument, Schema } from 'mongoose';

export const MARK_SCHEMA_NAME = 'Mark';

export interface MarkDocument {
  scriptId: string;
  examNumber: string;
  subject: string;
  markerRole: string;
  rawScore: number;
  adjustedScore?: number;
  maxMarks: number;
  feedback?: string;
  submittedAt: Date;
  markerId: string;
}

export type MarkModelDocument = HydratedDocument<MarkDocument>;

export const MarkSchema = new Schema<MarkDocument>(
  {
    scriptId: { type: String, required: true, index: true },
    examNumber: { type: String, required: true },
    subject: { type: String, required: true, index: true },
    markerRole: { type: String, required: true },
    rawScore: { type: Number, required: true, min: 0 },
    adjustedScore: { type: Number, min: 0 },
    maxMarks: { type: Number, required: true, min: 1 },
    feedback: { type: String },
    submittedAt: { type: Date, default: Date.now, index: true },
    markerId: { type: String, required: true, select: false },
  },
  { collection: 'marks', versionKey: false },
);

MarkSchema.index({ scriptId: 1, markerRole: 1 }, { unique: true });
MarkSchema.index({ subject: 1, submittedAt: -1 });
