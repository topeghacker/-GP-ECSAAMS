import { HydratedDocument, Schema } from 'mongoose';

export const AI_PROVIDER_SCHEMA_NAME = 'AiProvider';

export interface AiProviderDocument {
  name: string;
  displayName: string;
  type: string;
  isEnabled: boolean;
  isDefault: boolean;
  apiKeyRef?: string;
  models: string[];
  rateLimit?: number;
  tokenLimit?: number;
  usageStats?: Record<string, unknown>;
  costStats?: Record<string, unknown>;
}

export type AiProviderModelDocument = HydratedDocument<AiProviderDocument>;

export const AiProviderSchema = new Schema<AiProviderDocument>(
  {
    name: { type: String, required: true, unique: true },
    displayName: { type: String, required: true },
    type: { type: String, required: true },
    isEnabled: { type: Boolean, default: true },
    isDefault: { type: Boolean, default: false },
    apiKeyRef: { type: String },
    models: { type: [String], default: [] },
    rateLimit: { type: Number },
    tokenLimit: { type: Number },
    usageStats: { type: Schema.Types.Mixed },
    costStats: { type: Schema.Types.Mixed },
  },
  { collection: 'aiProviders', timestamps: true },
);
