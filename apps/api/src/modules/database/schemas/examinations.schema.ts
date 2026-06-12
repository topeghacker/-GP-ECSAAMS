import { HydratedDocument, Schema } from 'mongoose';

export const EXAMINATION_SCHEMA_NAME = 'Examination';

export interface ExaminationDocument {
  title: string;
  academicYear: string;
  program: string;
  grade: string;
  subject: string;
  session: string;
  date: Date;
  duration: number;
  venue: string;
  status: string;
  createdBy: string;
  rooms: Array<{ roomId: string; capacity: number }>;
  invigilators: Array<{ userId: string; role: string }>;
  conflictFlags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export type ExaminationModelDocument = HydratedDocument<ExaminationDocument>;

export const ExaminationSchema = new Schema<ExaminationDocument>(
  {
    title: { type: String, required: true },
    academicYear: { type: String, required: true },
    program: { type: String, required: true },
    grade: { type: String, required: true },
    subject: { type: String, required: true },
    session: { type: String, required: true },
    date: { type: Date, required: true },
    duration: { type: Number, required: true },
    venue: { type: String, required: true },
    status: { type: String, required: true, default: 'draft' },
    createdBy: { type: String, required: true },
    rooms: {
      type: [
        new Schema(
          {
            roomId: { type: String, required: true },
            capacity: { type: Number, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    invigilators: {
      type: [
        new Schema(
          {
            userId: { type: String, required: true },
            role: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    conflictFlags: { type: [String], default: [] },
  },
  { collection: 'examinations', timestamps: true },
);

ExaminationSchema.index({ academicYear: 1, program: 1, grade: 1, subject: 1, date: 1, session: 1 }, { unique: true });
ExaminationSchema.index({ status: 1, date: 1 });
