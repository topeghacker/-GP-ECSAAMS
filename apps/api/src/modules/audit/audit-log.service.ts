import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
  AUDIT_LOG_SCHEMA_NAME,
  type AuditLogDocument,
  type AuditLogModelDocument,
} from '../database/schemas/audit-logs.schema';

export interface AuditActor {
  userId?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditEventInput {
  entity: string;
  entityId: string;
  action: string;
  previousValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectModel(AUDIT_LOG_SCHEMA_NAME)
    private readonly auditLogModel: Model<AuditLogModelDocument>,
  ) {}

  async emit(actor: AuditActor | undefined, event: AuditEventInput) {
    const payload: AuditLogDocument = {
      userId: actor?.userId,
      userRole: actor?.userRole,
      ipAddress: actor?.ipAddress,
      userAgent: actor?.userAgent,
      entity: event.entity,
      entityId: event.entityId,
      action: event.action,
      previousValue: event.previousValue,
      newValue: event.newValue,
      metadata: event.metadata,
      timestamp: new Date(),
    };

    await this.auditLogModel.create(payload);
  }
}
