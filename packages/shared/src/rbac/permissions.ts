import type { RoleName } from '../types/common.types';

export const permissionResources = [
  'users',
  'students',
  'identityVault',
  'examinations',
  'rooms',
  'seatingPlans',
  'attendance',
  'examScripts',
  'marks',
  'reports',
  'auditLogs',
  'systemConfig',
  'aiProviders',
] as const;

export const permissionActions = [
  'create',
  'read',
  'update',
  'delete',
  'import',
  'export',
  'generate',
  'assign',
  'moderate',
  'approve',
] as const;

export type PermissionResource = (typeof permissionResources)[number];
export type PermissionAction = (typeof permissionActions)[number];

export interface PermissionDefinition {
  resource: PermissionResource;
  action: PermissionAction;
  description: string;
  roles: RoleName[];
}

export const permissionKey = (resource: PermissionResource, action: PermissionAction) =>
  `${resource}:${action}` as const;
