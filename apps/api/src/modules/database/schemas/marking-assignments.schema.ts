import { HydratedDocument, Schema } from 'mongoose';

export const MARKING_ASSIGNMENT_SCHEMA_NAME = 'MarkingAssignment';

export interface MarkingAssignmentDocument {
  scriptId: string;
  markerId: string;
  role: 'MarkerA' | 'MarkerB';
  assignedAt: Date;
  completedAt?: Date;
  status: 'Assigned' | 'Completed';
}

export type MarkingAssignmentModelDocument = HydratedDocument<MarkingAssignmentDocument>;

export const MarkingAssignmentSchema = new Schema<MarkingAssignmentDocument>(
  {
    scriptId: { type: String, required: true, index: true },
    markerId: { type: String, required: true, index: true },
    role: { type: String, required: true, enum: ['MarkerA', 'MarkerB'] },
    assignedAt: { type: Date, default: Date.now },
    completedAt: { type: Date },
    status: { type: String, required: true, default: 'Assigned', enum: ['Assigned', 'Completed'] },
  },
  { collection: 'markingAssignments', versionKey: false },
);

MarkingAssignmentSchema.index({ scriptId: 1, role: 1 }, { unique: true });
MarkingAssignmentSchema.index({ markerId: 1, status: 1, assignedAt: -1 });
