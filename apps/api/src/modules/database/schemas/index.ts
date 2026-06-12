import { AUDIT_LOG_SCHEMA_NAME, AuditLogSchema } from './audit-logs.schema';
import { AI_PROVIDER_SCHEMA_NAME, AiProviderSchema } from './ai-providers.schema';
import { API_KEY_SCHEMA_NAME, ApiKeySchema } from './api-keys.schema';
import { ATTENDANCE_SCHEMA_NAME, AttendanceSchema } from './attendance.schema';
import { EXAMINATION_SCHEMA_NAME, ExaminationSchema } from './examinations.schema';
import { EXAM_SCRIPT_SCHEMA_NAME, ExamScriptSchema } from './exam-scripts.schema';
import { GRADE_SCHEMA_NAME, GradeSchema } from './grades.schema';
import { IDENTITY_VAULT_SCHEMA_NAME, IdentityVaultSchema } from './identity-vault.schema';
import { MARKING_ASSIGNMENT_SCHEMA_NAME, MarkingAssignmentSchema } from './marking-assignments.schema';
import { MARK_SCHEMA_NAME, MarkSchema } from './marks.schema';
import { MODERATION_CASE_SCHEMA_NAME, ModerationCaseSchema } from './moderation-cases.schema';
import { NOTIFICATION_SCHEMA_NAME, NotificationSchema } from './notifications.schema';
import { PERMISSION_SCHEMA_NAME, PermissionSchema } from './permissions.schema';
import { PROGRAM_SCHEMA_NAME, ProgramSchema } from './programs.schema';
import { REPORT_SCHEMA_NAME, ReportSchema } from './reports.schema';
import { ROLE_SCHEMA_NAME, RoleSchema } from './roles.schema';
import { ROOM_LAYOUT_SCHEMA_NAME, RoomLayoutSchema } from './room-layouts.schema';
import { ROOM_SCHEMA_NAME, RoomSchema } from './rooms.schema';
import { SEATING_PLAN_SCHEMA_NAME, SeatingPlanSchema } from './seating-plans.schema';
import { STUDENT_SCHEMA_NAME, StudentSchema } from './students.schema';
import { SUBJECT_SCHEMA_NAME, SubjectSchema } from './subjects.schema';
import { SYSTEM_CONFIGURATION_SCHEMA_NAME, SystemConfigurationSchema } from './system-configurations.schema';
import { USER_SCHEMA_NAME, UserSchema } from './users.schema';

export const databaseSchemas = [
  { name: USER_SCHEMA_NAME, schema: UserSchema },
  { name: ROLE_SCHEMA_NAME, schema: RoleSchema },
  { name: PERMISSION_SCHEMA_NAME, schema: PermissionSchema },
  { name: STUDENT_SCHEMA_NAME, schema: StudentSchema },
  { name: IDENTITY_VAULT_SCHEMA_NAME, schema: IdentityVaultSchema },
  { name: PROGRAM_SCHEMA_NAME, schema: ProgramSchema },
  { name: GRADE_SCHEMA_NAME, schema: GradeSchema },
  { name: SUBJECT_SCHEMA_NAME, schema: SubjectSchema },
  { name: EXAMINATION_SCHEMA_NAME, schema: ExaminationSchema },
  { name: ROOM_SCHEMA_NAME, schema: RoomSchema },
  { name: ROOM_LAYOUT_SCHEMA_NAME, schema: RoomLayoutSchema },
  { name: SEATING_PLAN_SCHEMA_NAME, schema: SeatingPlanSchema },
  { name: ATTENDANCE_SCHEMA_NAME, schema: AttendanceSchema },
  { name: EXAM_SCRIPT_SCHEMA_NAME, schema: ExamScriptSchema },
  { name: MARK_SCHEMA_NAME, schema: MarkSchema },
  { name: MARKING_ASSIGNMENT_SCHEMA_NAME, schema: MarkingAssignmentSchema },
  { name: MODERATION_CASE_SCHEMA_NAME, schema: ModerationCaseSchema },
  { name: NOTIFICATION_SCHEMA_NAME, schema: NotificationSchema },
  { name: REPORT_SCHEMA_NAME, schema: ReportSchema },
  { name: AUDIT_LOG_SCHEMA_NAME, schema: AuditLogSchema },
  { name: SYSTEM_CONFIGURATION_SCHEMA_NAME, schema: SystemConfigurationSchema },
  { name: AI_PROVIDER_SCHEMA_NAME, schema: AiProviderSchema },
  { name: API_KEY_SCHEMA_NAME, schema: ApiKeySchema },
];
