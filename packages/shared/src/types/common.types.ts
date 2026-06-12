export const roleNames = [
  'SuperAdmin',
  'SchoolDirector',
  'ExaminationOfficer',
  'AssessmentCoordinator',
  'ProgramCoordinator',
  'Invigilator',
  'Marker',
  'Observer',
] as const;

export type RoleName = (typeof roleNames)[number];

export const statusValues = ['active', 'inactive', 'archived', 'draft', 'suspended'] as const;
export type EntityStatus = (typeof statusValues)[number];

export interface TimestampedEntity {
  createdAt: Date;
  updatedAt: Date;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface AuditMetadata {
  requestId?: string;
  correlationId?: string;
  source?: string;
  [key: string]: string | number | boolean | null | undefined;
}
