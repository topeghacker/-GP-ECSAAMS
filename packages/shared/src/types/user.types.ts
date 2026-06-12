import type { RoleName } from './common.types';

export interface UserPermission {
  resource: string;
  action: string;
}

export interface RefreshTokenRecord {
  tokenHash: string;
  issuedAt: Date;
  expiresAt: Date;
  lastUsedAt?: Date;
  revokedAt?: Date;
  deviceId?: string;
  ipAddress?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: RoleName;
  permissions: UserPermission[];
  status: 'active' | 'inactive' | 'suspended';
  mfaEnabled: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}
