import { HydratedDocument, Schema } from 'mongoose';

export const MODERATION_CASE_SCHEMA_NAME = 'ModerationCase';

export interface ModerationCaseDocument {
  scriptId: string;
  variance: number;
  markerAScore: number;
  markerBScore: number;
  threshold: number;
  status: string;
  moderatorId?: string;
  resolution?: string;
  createdAt: Date;
}

export type ModerationCaseModelDocument = HydratedDocument<ModerationCaseDocument>;

export const ModerationCaseSchema = new Schema<ModerationCaseDocument>(
  {
    scriptId: { type: String, required: true, unique: true },
    variance: { type: Number, required: true, min: 0 },
    markerAScore: { type: Number, required: true, min: 0 },
    markerBScore: { type: Number, required: true, min: 0 },
    threshold: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, default: 'open' },
    moderatorId: { type: String },
    resolution: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'moderationCases' },
);
