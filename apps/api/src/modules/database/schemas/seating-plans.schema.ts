import { HydratedDocument, Schema } from 'mongoose';

export const SEATING_PLAN_SCHEMA_NAME = 'SeatingPlan';

export interface SeatingPlanDocument {
  examinationId: string;
  roomId: string;
  assignments: Array<{ examNumber: string; seatNumber: string; row?: number; column?: number }>;
  generatedAt: Date;
  algorithm: string;
  conflictReport: string[];
  status: string;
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
            examNumber: { type: String, required: true },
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
  },
  { collection: 'seatingPlans' },
);

SeatingPlanSchema.index({ examinationId: 1, roomId: 1 }, { unique: true });
