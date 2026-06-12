import { HydratedDocument, Schema, Types } from 'mongoose';

export const SUBJECT_SCHEMA_NAME = 'Subject';

export interface SubjectDocument {
  name: string;
  code: string;
  programId: Types.ObjectId;
  gradeId: Types.ObjectId;
  maxMarks: number;
  passMark: number;
  examDuration: number;
}

export type SubjectModelDocument = HydratedDocument<SubjectDocument>;

export const SubjectSchema = new Schema<SubjectDocument>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    programId: { type: Schema.Types.ObjectId, required: true, ref: 'Program' },
    gradeId: { type: Schema.Types.ObjectId, required: true, ref: 'Grade' },
    maxMarks: { type: Number, required: true, min: 1 },
    passMark: { type: Number, required: true, min: 0 },
    examDuration: { type: Number, required: true, min: 1 },
  },
  { collection: 'subjects' },
);

SubjectSchema.index({ programId: 1, gradeId: 1, code: 1 }, { unique: true });
