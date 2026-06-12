import { HydratedDocument, Schema } from 'mongoose';

export const EXAM_SCRIPT_SCHEMA_NAME = 'ExamScript';

export interface ExamScriptDocument {
  scriptId: string;
  examinationId: string;
  examNumber: string;
  subject: string;
  status: string;
  receivedAt?: Date;
  distributedAt?: Date;
  collectedAt?: Date;
  scannedAt?: Date;
  markedAt?: Date;
  moderatedAt?: Date;
  archivedAt?: Date;
  chainOfCustody: Array<{ event: string; userId: string; timestamp: Date; note?: string }>;
}

export type ExamScriptModelDocument = HydratedDocument<ExamScriptDocument>;

export const ExamScriptSchema = new Schema<ExamScriptDocument>(
  {
    scriptId: { type: String, required: true, unique: true },
    examinationId: { type: String, required: true },
    examNumber: { type: String, required: true },
    subject: { type: String, required: true },
    status: { type: String, required: true, default: 'registered' },
    receivedAt: { type: Date },
    distributedAt: { type: Date },
    collectedAt: { type: Date },
    scannedAt: { type: Date },
    markedAt: { type: Date },
    moderatedAt: { type: Date },
    archivedAt: { type: Date },
    chainOfCustody: {
      type: [
        new Schema(
          {
            event: { type: String, required: true },
            userId: { type: String, required: true },
            timestamp: { type: Date, required: true },
            note: { type: String },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { collection: 'examScripts', timestamps: true },
);

ExamScriptSchema.index({ examinationId: 1, examNumber: 1, subject: 1 }, { unique: true });
