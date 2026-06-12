import { HydratedDocument, Schema } from 'mongoose';

export const AUDIT_LOG_SCHEMA_NAME = 'AuditLog';

export interface AuditLogDocument {
  userId?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  entity: string;
  entityId: string;
  action: string;
  previousValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  timestamp: Date;
}

export type AuditLogModelDocument = HydratedDocument<AuditLogDocument>;

export const AuditLogSchema = new Schema<AuditLogDocument>(
  {
    userId: { type: String },
    userRole: { type: String },
    ipAddress: { type: String },
    userAgent: { type: String },
    entity: { type: String, required: true },
    entityId: { type: String, required: true },
    action: { type: String, required: true },
    previousValue: { type: Schema.Types.Mixed },
    newValue: { type: Schema.Types.Mixed },
    metadata: { type: Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now },
  },
  { collection: 'auditLogs', versionKey: false },
);

AuditLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 220752000 });
AuditLogSchema.index({ entity: 1, entityId: 1, timestamp: -1 });

const immutableError = () => {
  throw new Error('Audit logs are immutable and cannot be updated or deleted.');
};

AuditLogSchema.pre('updateOne', immutableError);
AuditLogSchema.pre('updateMany', immutableError);
AuditLogSchema.pre('findOneAndUpdate', immutableError);
AuditLogSchema.pre('deleteOne', immutableError);
AuditLogSchema.pre('deleteMany', immutableError);
AuditLogSchema.pre('findOneAndDelete', immutableError);
