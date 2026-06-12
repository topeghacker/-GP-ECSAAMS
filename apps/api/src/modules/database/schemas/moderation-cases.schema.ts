import { HydratedDocument, Schema } from 'mongoose';

export const MODERATION_CASE_SCHEMA_NAME = 'ModerationCase';

export interface ModerationCaseDocument {
  scriptId: string;
  examinationId: string;
  subject: string;
  variance: number;
  percentageDifference: number;
  markerAScore: number;
  markerBScore: number;
  threshold: number;
  thresholdPercentage: number;
  status: 'Pending' | 'InReview' | 'Resolved';
  coordinatorId?: string;
  moderatorId?: string;
  resolutionType?: string;
  resolution?: string;
  finalScore?: number;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type ModerationCaseModelDocument = HydratedDocument<ModerationCaseDocument>;

export const ModerationCaseSchema = new Schema<ModerationCaseDocument>(
  {
    scriptId: { type: String, required: true, unique: true },
    examinationId: { type: String, required: true, index: true },
    subject: { type: String, required: true, index: true },
    variance: { type: Number, required: true, min: 0 },
    percentageDifference: { type: Number, required: true, min: 0 },
    markerAScore: { type: Number, required: true, min: 0 },
    markerBScore: { type: Number, required: true, min: 0 },
    threshold: { type: Number, required: true, min: 0 },
    thresholdPercentage: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, default: 'Pending', enum: ['Pending', 'InReview', 'Resolved'] },
    coordinatorId: { type: String },
    moderatorId: { type: String },
    resolutionType: { type: String },
    resolution: { type: String },
    finalScore: { type: Number, min: 0 },
    resolvedAt: { type: Date },
  },
  { collection: 'moderationCases', timestamps: true, versionKey: false },
);

ModerationCaseSchema.index({ status: 1, subject: 1, createdAt: -1 });
ModerationCaseSchema.index({ coordinatorId: 1, status: 1, createdAt: -1 });
