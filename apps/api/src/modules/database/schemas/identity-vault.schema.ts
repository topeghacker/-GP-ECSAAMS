import { HydratedDocument, Schema } from 'mongoose';

export const IDENTITY_VAULT_SCHEMA_NAME = 'IdentityVault';

export interface IdentityVaultAccessLog {
  userId: string;
  action: string;
  reason: string;
  accessedAt: Date;
}

export interface IdentityVaultDocument {
  examNumber: string;
  studentId: string;
  mappingHash: string;
  academicYear: string;
  campusId: string;
  accessLog: IdentityVaultAccessLog[];
  createdAt: Date;
}

export type IdentityVaultModelDocument = HydratedDocument<IdentityVaultDocument>;

export const IdentityVaultSchema = new Schema<IdentityVaultDocument>(
  {
    examNumber: { type: String, required: true, select: false },
    studentId: { type: String, required: true, select: false },
    mappingHash: { type: String, required: true, unique: true },
    academicYear: { type: String, required: true },
    campusId: { type: String, required: true },
    accessLog: {
      type: [
        new Schema(
          {
            userId: { type: String, required: true },
            action: { type: String, required: true },
            reason: { type: String, required: true },
            accessedAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
      select: false,
    },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'identityVault', versionKey: false },
);

IdentityVaultSchema.index({ academicYear: 1, campusId: 1, mappingHash: 1 }, { unique: true });
