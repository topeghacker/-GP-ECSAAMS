import { HydratedDocument, Schema } from 'mongoose';

export const PROGRAM_SCHEMA_NAME = 'Program';

export interface ProgramDocument {
  name: string;
  code: string;
  description: string;
  grades: string[];
  subjects: string[];
  isActive: boolean;
}

export type ProgramModelDocument = HydratedDocument<ProgramDocument>;

export const ProgramSchema = new Schema<ProgramDocument>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    description: { type: String, required: true },
    grades: { type: [String], default: [] },
    subjects: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { collection: 'programs' },
);
