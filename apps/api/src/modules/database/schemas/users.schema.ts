import { HydratedDocument, Schema } from 'mongoose';

export const USER_SCHEMA_NAME = 'User';

export interface RefreshTokenRecord {
  tokenHash: string;
  issuedAt: Date;
  expiresAt: Date;
  lastUsedAt?: Date;
  revokedAt?: Date;
  deviceId?: string;
  ipAddress?: string;
}

export interface UserDocument {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: string;
  permissions: Array<{ resource: string; action: string }>;
  status: 'active' | 'inactive' | 'suspended';
  mfaSecret?: string;
  mfaEnabled: boolean;
  lastLogin?: Date;
  refreshTokens: RefreshTokenRecord[];
  createdAt: Date;
  updatedAt: Date;
}

export type UserModelDocument = HydratedDocument<UserDocument>;

const RefreshTokenSchema = new Schema<RefreshTokenRecord>(
  {
    tokenHash: { type: String, required: true },
    issuedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date },
    revokedAt: { type: Date },
    deviceId: { type: String },
    ipAddress: { type: String },
  },
  { _id: false },
);

export const UserSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    password: { type: String, required: true, select: false },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    role: { type: String, required: true },
    permissions: [
      new Schema(
        {
          resource: { type: String, required: true },
          action: { type: String, required: true },
        },
        { _id: false },
      ),
    ],
    status: { type: String, required: true, default: 'active' },
    mfaSecret: { type: String, select: false },
    mfaEnabled: { type: Boolean, default: false },
    lastLogin: { type: Date },
    refreshTokens: { type: [RefreshTokenSchema], default: [] },
  },
  {
    collection: 'users',
    timestamps: true,
  },
);

UserSchema.index({ email: 1 }, { unique: true });
UserSchema.index({ role: 1 });
UserSchema.index({ status: 1 });
