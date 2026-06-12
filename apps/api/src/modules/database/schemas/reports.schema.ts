import { HydratedDocument, Schema } from 'mongoose';

export const REPORT_SCHEMA_NAME = 'Report';

export interface ReportDocument {
  type: string;
  title: string;
  parameters: Record<string, unknown>;
  generatedBy: string;
  fileUrl?: string;
  format: string;
  status: string;
  createdAt: Date;
}

export type ReportModelDocument = HydratedDocument<ReportDocument>;

export const ReportSchema = new Schema<ReportDocument>(
  {
    type: { type: String, required: true },
    title: { type: String, required: true },
    parameters: { type: Schema.Types.Mixed, required: true },
    generatedBy: { type: String, required: true },
    fileUrl: { type: String },
    format: { type: String, required: true },
    status: { type: String, required: true, default: 'queued' },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'reports' },
);
