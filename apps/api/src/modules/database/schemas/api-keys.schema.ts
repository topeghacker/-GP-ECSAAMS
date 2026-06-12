import { HydratedDocument, Schema } from 'mongoose';

export const API_KEY_SCHEMA_NAME = 'ApiKey';

export interface ApiKeyDocument {
  name: string;
  keyHash: string;
  providerId: string;
  permissions: string[];
  lastUsedAt?: Date;
  expiresAt?: Date;
  createdBy: string;
  createdAt: Date;
}

export type ApiKeyModelDocument = HydratedDocument<ApiKeyDocument>;

export const ApiKeySchema = new Schema<ApiKeyDocument>(
  {
    name: { type: String, required: true },
    keyHash: { type: String, required: true, unique: true, select: false },
    providerId: { type: String, required: true },
    permissions: { type: [String], default: [] },
    lastUsedAt: { type: Date },
    expiresAt: { type: Date },
    createdBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'apiKeys' },
);

ApiKeySchema.index({ providerId: 1, expiresAt: 1 });
