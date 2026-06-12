import { HydratedDocument, Schema } from 'mongoose';

export const SEATING_PLAN_SCHEMA_NAME = 'SeatingPlan';

export interface SeatingPlanDocument {
  examinationId: string;
  roomId: string;
  assignments: Array<{
    studentId: string;
    examNumber: string;
    grade?: string;
    section?: string;
    siblingIds?: string[];
    seatId: string;
    seatNumber: string;
    row?: number;
    column?: number;
  }>;
  generatedAt: Date;
  algorithm: string;
  conflictReport: string[];
  status: string;
  constraintSnapshot?: Record<string, unknown>;
  layoutSnapshot?: Record<string, unknown>;
  stats?: { utilization: number; violations: number; score: number };
  feasible?: boolean;
  studentCount?: number;
  seatCount?: number;
}

export type SeatingPlanModelDocument = HydratedDocument<SeatingPlanDocument>;

export const SeatingPlanSchema = new Schema<SeatingPlanDocument>(
  {
    examinationId: { type: String, required: true },
    roomId: { type: String, required: true },
    assignments: {
      type: [
        new Schema(
          {
            studentId: { type: String, required: true },
            examNumber: { type: String, required: true },
            grade: { type: String },
            section: { type: String },
            siblingIds: { type: [String], default: [] },
            seatId: { type: String, required: true },
            seatNumber: { type: String, required: true },
            row: { type: Number },
            column: { type: Number },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    generatedAt: { type: Date, default: Date.now },
    algorithm: { type: String, required: true },
    conflictReport: { type: [String], default: [] },
    status: { type: String, required: true, default: 'generated' },
    constraintSnapshot: { type: Schema.Types.Mixed },
    layoutSnapshot: { type: Schema.Types.Mixed },
    stats: {
      type: new Schema(
        {
          utilization: { type: Number, default: 0 },
          violations: { type: Number, default: 0 },
          score: { type: Number, default: 0 },
        },
        { _id: false },
      ),
    },
    feasible: { type: Boolean, default: true },
    studentCount: { type: Number, default: 0 },
    seatCount: { type: Number, default: 0 },
  },
  { collection: 'seatingPlans' },
);

SeatingPlanSchema.index({ examinationId: 1, roomId: 1 }, { unique: true });
