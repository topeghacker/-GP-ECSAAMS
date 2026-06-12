import type { RoleName } from '../types/common.types';
import {
  permissionActions,
  permissionKey,
  permissionResources,
  type PermissionAction,
  type PermissionDefinition,
  type PermissionResource,
} from './permissions';

const allActions = [...permissionActions];
const allResources = [...permissionResources];

type PermissionMap = Record<RoleName, Record<PermissionResource, PermissionAction[]>>;

const permissionMap: PermissionMap = {
  SuperAdmin: Object.fromEntries(
    allResources.map((resource) => [resource, allActions]),
  ) as Record<PermissionResource, PermissionAction[]>,
  SchoolDirector: {
    users: ['read', 'export', 'approve'],
    students: ['read', 'export'],
    identityVault: ['read'],
    examinations: ['read', 'export', 'approve'],
    rooms: ['read', 'export'],
    seatingPlans: ['read', 'export'],
    attendance: ['read', 'export'],
    examScripts: ['read', 'export'],
    marks: ['read', 'export', 'approve'],
    reports: ['read', 'export', 'generate'],
    auditLogs: ['read', 'export'],
    systemConfig: ['read'],
    aiProviders: ['read'],
  },
  ExaminationOfficer: {
    users: ['read'],
    students: ['read', 'import', 'export', 'generate'],
    identityVault: ['read', 'generate'],
    examinations: ['create', 'read', 'update', 'delete', 'import', 'export', 'generate', 'assign', 'approve'],
    rooms: ['create', 'read', 'update', 'delete', 'import', 'export', 'assign'],
    seatingPlans: ['create', 'read', 'update', 'delete', 'generate', 'assign', 'export'],
    attendance: ['create', 'read', 'update', 'delete', 'import', 'export'],
    examScripts: ['create', 'read', 'update', 'delete', 'assign', 'generate', 'export'],
    marks: ['read', 'export'],
    reports: ['read', 'generate', 'export'],
    auditLogs: ['read'],
    systemConfig: ['read'],
    aiProviders: ['read'],
  },
  AssessmentCoordinator: {
    users: ['read'],
    students: ['read'],
    identityVault: [],
    examinations: ['read', 'assign'],
    rooms: ['read'],
    seatingPlans: ['read'],
    attendance: ['read'],
    examScripts: ['read', 'update', 'assign', 'export'],
    marks: ['create', 'read', 'update', 'assign', 'moderate', 'approve', 'export'],
    reports: ['read', 'generate', 'export'],
    auditLogs: ['read'],
    systemConfig: ['read'],
    aiProviders: ['read'],
  },
  ProgramCoordinator: {
    users: ['read'],
    students: ['read', 'export'],
    identityVault: [],
    examinations: ['read', 'create', 'update', 'approve'],
    rooms: ['read'],
    seatingPlans: ['read'],
    attendance: ['read'],
    examScripts: ['read'],
    marks: ['read', 'export'],
    reports: ['read', 'generate', 'export'],
    auditLogs: ['read'],
    systemConfig: ['read'],
    aiProviders: ['read'],
  },
  Invigilator: {
    users: ['read'],
    students: ['read'],
    identityVault: [],
    examinations: ['read'],
    rooms: ['read'],
    seatingPlans: ['read'],
    attendance: ['read', 'update', 'create'],
    examScripts: ['read', 'update'],
    marks: [],
    reports: ['read'],
    auditLogs: [],
    systemConfig: [],
    aiProviders: [],
  },
  Marker: {
    users: [],
    students: [],
    identityVault: [],
    examinations: ['read'],
    rooms: [],
    seatingPlans: [],
    attendance: [],
    examScripts: ['read', 'update'],
    marks: ['create', 'read', 'update'],
    reports: ['read'],
    auditLogs: [],
    systemConfig: [],
    aiProviders: [],
  },
  Observer: {
    users: [],
    students: ['read'],
    identityVault: [],
    examinations: ['read'],
    rooms: ['read'],
    seatingPlans: ['read'],
    attendance: ['read'],
    examScripts: ['read'],
    marks: ['read'],
    reports: ['read'],
    auditLogs: ['read'],
    systemConfig: [],
    aiProviders: [],
  },
};

export const permissionsByRole = permissionMap;

export const permissionMatrix: PermissionDefinition[] = allResources.flatMap((resource) =>
  allActions.map((action) => ({
    resource,
    action,
    description: `${action} access to ${resource}`,
    roles: (Object.keys(permissionMap) as RoleName[]).filter((role) =>
      permissionMap[role][resource].includes(action),
    ),
  })),
);

export const permissionLookup = new Map(
  permissionMatrix.map((permission) => [permissionKey(permission.resource, permission.action), permission]),
);

export const hasPermission = (role: RoleName, resource: PermissionResource, action: PermissionAction) =>
  permissionsByRole[role][resource].includes(action);
