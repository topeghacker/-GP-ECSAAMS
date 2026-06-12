import { HydratedDocument, Schema } from 'mongoose';

export const ATTENDANCE_SCHEMA_NAME = 'Attendance';

export interface AttendanceDocument {
  examinationId: string;
  academicYear: string;
  studentId: string;
  examNumber: string;
  roomId: string;
  seatNumber: string;
  status: string;
  scanMethod: string;
  scannedAt?: Date;
  scannedBy?: string;
  notes?: string;
}

export type AttendanceModelDocument = HydratedDocument<AttendanceDocument>;

export const AttendanceSchema = new Schema<AttendanceDocument>(
  {
    examinationId: { type: String, required: true },
    academicYear: { type: String, required: true },
    studentId: { type: String, required: true, select: false },
    examNumber: { type: String, required: true },
    roomId: { type: String, required: true },
    seatNumber: { type: String, required: true },
    status: { type: String, required: true, default: 'pending' },
    scanMethod: { type: String, required: true, default: 'manual' },
    scannedAt: { type: Date },
    scannedBy: { type: String },
    notes: { type: String },
  },
  { collection: 'attendance', timestamps: true },
);

AttendanceSchema.index({ examinationId: 1, examNumber: 1 }, { unique: true });
AttendanceSchema.index({ academicYear: 1, examNumber: 1 });
AttendanceSchema.index({ roomId: 1, seatNumber: 1 });
