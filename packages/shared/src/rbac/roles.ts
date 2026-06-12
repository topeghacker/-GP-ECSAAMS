import type { RoleName } from '../types/common.types';

export interface RoleDefinition {
  name: RoleName;
  displayName: string;
  description: string;
}

export const roles: RoleDefinition[] = [
  {
    name: 'SuperAdmin',
    displayName: 'Super Administrator',
    description: 'Owns tenant-wide governance, security, and platform administration.',
  },
  {
    name: 'SchoolDirector',
    displayName: 'School Director',
    description: 'Reviews operational readiness, exports reports, and monitors compliance.',
  },
  {
    name: 'ExaminationOfficer',
    displayName: 'Examination Officer',
    description: 'Runs examination operations from planning through attendance and script custody.',
  },
  {
    name: 'AssessmentCoordinator',
    displayName: 'Assessment Coordinator',
    description: 'Coordinates marking allocation, moderation, and anonymous assessment controls.',
  },
  {
    name: 'ProgramCoordinator',
    displayName: 'Program Coordinator',
    description: 'Maintains programme, grade, and subject structures for academic delivery.',
  },
  {
    name: 'Invigilator',
    displayName: 'Invigilator',
    description: 'Executes exam-room attendance, incident logging, and invigilation updates.',
  },
  {
    name: 'Marker',
    displayName: 'Marker',
    description: 'Marks anonymised scripts and submits scoring outcomes only for assigned work.',
  },
  {
    name: 'Observer',
    displayName: 'Observer',
    description: 'Consumes non-sensitive read-only information for oversight and assurance.',
  },
];

export const systemRoleNames = roles.map((role) => role.name);
