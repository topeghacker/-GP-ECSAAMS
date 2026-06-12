import { HydratedDocument, Schema } from 'mongoose';

export const ROLE_SCHEMA_NAME = 'Role';

export interface RoleDocument {
  name: string;
  displayName: string;
  description: string;
  permissions: Array<{ resource: string; action: string }>;
  isSystem: boolean;
  createdAt: Date;
}

export type RoleModelDocument = HydratedDocument<RoleDocument>;

export const RoleSchema = new Schema<RoleDocument>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    displayName: { type: String, required: true },
    description: { type: String, required: true },
    permissions: [
      new Schema(
        {
          resource: { type: String, required: true },
          action: { type: String, required: true },
        },
        { _id: false },
      ),
    ],
    isSystem: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'roles' },
);
