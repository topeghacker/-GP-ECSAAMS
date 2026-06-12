import { HydratedDocument, Schema } from 'mongoose';

export const STUDENT_SCHEMA_NAME = 'Student';

export interface StudentDocument {
  studentId: string;
  academicYear: string;
  program: string;
  grade: string;
  section?: string;
  homeroom?: string;
  gender: string;
  status: string;
  examNumber: string;
  examNumberHash: string;
  secretCode: string;
  secretCodeHash: string;
  siblingIds?: string[];
  qrCodeData?: string;
  barcodeData?: string;
  importBatch?: string;
  duplicateOf?: string;
  campusId: string;
  createdAt: Date;
  updatedAt: Date;
}

export type StudentModelDocument = HydratedDocument<StudentDocument>;

export const StudentSchema = new Schema<StudentDocument>(
  {
    studentId: { type: String, required: true, trim: true },
    academicYear: { type: String, required: true },
    program: { type: String, required: true },
    grade: { type: String, required: true },
    section: { type: String },
    homeroom: { type: String },
    gender: { type: String, required: true },
    status: { type: String, required: true, default: 'active' },
    examNumber: { type: String, required: true, select: false },
    examNumberHash: { type: String, required: true },
    secretCode: { type: String, required: true, select: false },
    secretCodeHash: { type: String, required: true },
    siblingIds: { type: [String], default: [] },
    qrCodeData: { type: String },
    barcodeData: { type: String },
    importBatch: { type: String },
    duplicateOf: { type: String },
    campusId: { type: String, required: true },
  },
  { collection: 'students', timestamps: true },
);

StudentSchema.index({ academicYear: 1, program: 1, grade: 1, studentId: 1 }, { unique: true });
StudentSchema.index({ academicYear: 1, campusId: 1, examNumberHash: 1 }, { unique: true });
StudentSchema.index({ importBatch: 1, duplicateOf: 1 });
