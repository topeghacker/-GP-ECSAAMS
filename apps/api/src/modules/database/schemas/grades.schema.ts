import { HydratedDocument, Schema, Types } from 'mongoose';

export const GRADE_SCHEMA_NAME = 'Grade';

export interface GradeDocument {
  name: string;
  code: string;
  programId: Types.ObjectId;
  level: number;
  subjects: Types.ObjectId[];
}

export type GradeModelDocument = HydratedDocument<GradeDocument>;

export const GradeSchema = new Schema<GradeDocument>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    programId: { type: Schema.Types.ObjectId, required: true, ref: 'Program' },
    level: { type: Number, required: true },
    subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }],
  },
  { collection: 'grades' },
);

GradeSchema.index({ programId: 1, code: 1 }, { unique: true });
