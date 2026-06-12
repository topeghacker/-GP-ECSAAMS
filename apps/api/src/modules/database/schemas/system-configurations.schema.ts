import { HydratedDocument, Schema } from 'mongoose';

export const SYSTEM_CONFIGURATION_SCHEMA_NAME = 'SystemConfiguration';

export interface SystemConfigurationDocument {
  key: string;
  value: unknown;
  description: string;
  category: string;
  isSecret: boolean;
  updatedBy: string;
  updatedAt: Date;
}

export type SystemConfigurationModelDocument = HydratedDocument<SystemConfigurationDocument>;

export const SystemConfigurationSchema = new Schema<SystemConfigurationDocument>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Schema.Types.Mixed, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    isSecret: { type: Boolean, default: false },
    updatedBy: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'systemConfigurations' },
);
