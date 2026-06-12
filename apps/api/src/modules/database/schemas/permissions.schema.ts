import { HydratedDocument, Schema } from 'mongoose';

export const PERMISSION_SCHEMA_NAME = 'Permission';

export interface PermissionDocument {
  resource: string;
  action: string;
  description: string;
  roles: string[];
  isSystem: boolean;
}

export type PermissionModelDocument = HydratedDocument<PermissionDocument>;

export const PermissionSchema = new Schema<PermissionDocument>(
  {
    resource: { type: String, required: true },
    action: { type: String, required: true },
    description: { type: String, required: true },
    roles: { type: [String], default: [] },
    isSystem: { type: Boolean, default: true },
  },
  { collection: 'permissions' },
);

PermissionSchema.index({ resource: 1, action: 1 }, { unique: true });
