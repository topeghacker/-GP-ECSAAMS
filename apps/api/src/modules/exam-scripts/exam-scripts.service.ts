import { Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { ExamScriptDocument } from '../database/schemas/exam-scripts.schema';
import { domainEventEmitter } from '../common/domain-events';
import { CreateScriptDto } from './dto/create-script.dto';
import { ScriptQueryDto } from './dto/script-query.dto';
import { UpdateScriptStatusDto } from './dto/update-script-status.dto';
import { ExamScriptsRepository } from './exam-scripts.repository';
import { ScriptCreatedEvent } from './events/script-created.event';
import { ScriptMissingEvent } from './events/script-missing.event';
import { ScriptStatusChangedEvent } from './events/script-status-changed.event';
import { scriptIdGenerator } from './script-id-generator';
import { ScriptStatus, scriptLifecycleStateMachine } from './lifecycle-state-machine';

export interface CustodyEntry {
  status: ScriptStatus;
  changedBy: string;
  timestamp: Date;
  notes?: string;
  location?: string;
}

@Injectable()
export class ExamScriptsService {
  constructor(private readonly repository: ExamScriptsRepository) {}

  async batchCreateScripts(examinationId: string, count: number) {
    const examination = await this.repository.findExamination(examinationId);
    if (!examination) {
      throw new NotFoundException(`Examination ${examinationId} was not found.`);
    }

    const payload = new CreateScriptDto();
    payload.count = count;

    const year = new Date().getFullYear();
    const nextSequence = (await this.repository.getNextSequenceForYear(year)) + 1;
    const now = new Date();
    const identifiers = scriptIdGenerator.generateBatch(year, nextSequence, payload.count);

    const scripts: ExamScriptDocument[] = identifiers.map(({ scriptId, sequenceNumber }) => ({
      scriptId,
      examinationId,
      subject: examination.subject,
      status: ScriptStatus.Created,
      year,
      sequenceNumber,
      qrCodePayload: JSON.stringify({ type: 'exam-script', scriptId, examinationId, subject: examination.subject }),
      barcodePayload: scriptId,
      chainOfCustody: [
        {
          status: ScriptStatus.Created,
          changedBy: 'system',
          timestamp: now,
          notes: `Batch-created for ${examination.title}`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    }));

    const created = await this.repository.createMany(scripts);
    await Promise.all(
      created.map((script) =>
        this.repository.createAuditLog({
          userId: 'system',
          entity: 'ExamScript',
          entityId: script.scriptId,
          action: 'batch-created',
          newValue: { status: script.status, examinationId: script.examinationId },
        }),
      ),
    );

    created.forEach((script) => {
      domainEventEmitter.emit('exam-script.created', new ScriptCreatedEvent(script.scriptId, script.examinationId));
    });

    return created;
  }

  async issueScripts(scriptIds: string[], roomId: string, invigilatorId: string) {
    const scripts = await this.repository.findByScriptIds(scriptIds);
    const now = new Date();

    for (const script of scripts) {
      const previousStatus = script.status as ScriptStatus;
      script.status = scriptLifecycleStateMachine.transition(previousStatus, ScriptStatus.Issued);
      script.roomId = roomId;
      script.invigilatorId = invigilatorId;
      script.issuedAt = now;
      script.chainOfCustody.push(this.createCustodyEntry(ScriptStatus.Issued, invigilatorId, now, roomId, 'Issued to room for controlled distribution'));
      await this.repository.save(script);
      await this.logStatusChange(script.scriptId, previousStatus, ScriptStatus.Issued, invigilatorId);
    }

    return scripts.map((script) => script.toObject());
  }

  async distributeScript(scriptId: string, examNumber: string, changedBy = 'system') {
    const script = await this.getScriptOrThrow(scriptId);
    const previousStatus = script.status as ScriptStatus;
    script.status = scriptLifecycleStateMachine.transition(previousStatus, ScriptStatus.Distributed);
    script.examNumber = examNumber;
    script.distributedAt = new Date();
    script.chainOfCustody.push(
      this.createCustodyEntry(ScriptStatus.Distributed, changedBy, script.distributedAt, script.roomId, `Distributed against anonymous exam number ${examNumber}`),
    );

    const updated = await this.repository.save(script);
    await this.logStatusChange(scriptId, previousStatus, ScriptStatus.Distributed, changedBy);
    return updated;
  }

  async collectScript(scriptId: string, collectedBy: string, location?: string, notes?: string) {
    const script = await this.getScriptOrThrow(scriptId);
    const previousStatus = script.status as ScriptStatus;
    script.status = scriptLifecycleStateMachine.transition(previousStatus, ScriptStatus.Collected);
    script.collectedAt = new Date();
    script.collectedBy = collectedBy;
    script.chainOfCustody.push(this.createCustodyEntry(ScriptStatus.Collected, collectedBy, script.collectedAt, location ?? script.roomId, notes));

    const updated = await this.repository.save(script);
    await this.logStatusChange(scriptId, previousStatus, ScriptStatus.Collected, collectedBy);
    return updated;
  }

  async scanScript(scriptId: string, scannedBy: string, notes?: string) {
    const script = await this.getScriptOrThrow(scriptId);
    const previousStatus = script.status as ScriptStatus;
    script.status = scriptLifecycleStateMachine.transition(previousStatus, ScriptStatus.Scanned);
    script.scannedAt = new Date();
    script.scannedBy = scannedBy;
    script.chainOfCustody.push(this.createCustodyEntry(ScriptStatus.Scanned, scannedBy, script.scannedAt, script.roomId, notes ?? 'Scanned into the marking pipeline'));

    const updated = await this.repository.save(script);
    await this.logStatusChange(scriptId, previousStatus, ScriptStatus.Scanned, scannedBy);
    return updated;
  }

  async updateScriptStatus(scriptId: string, update: UpdateScriptStatusDto) {
    const script = await this.getScriptOrThrow(scriptId);
    const previousStatus = script.status as ScriptStatus;
    const nextStatus = scriptLifecycleStateMachine.transition(previousStatus, update.status);
    const changedBy = update.changedBy ?? 'system';
    const timestamp = new Date();

    script.status = nextStatus;
    if (update.roomId) {
      script.roomId = update.roomId;
    }
    if (update.invigilatorId) {
      script.invigilatorId = update.invigilatorId;
    }
    if (update.examNumber) {
      script.examNumber = update.examNumber;
    }
    if (nextStatus === ScriptStatus.Issued) {
      script.issuedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Distributed) {
      script.distributedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Collected) {
      script.collectedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Scanned) {
      script.scannedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Marked) {
      script.markedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Moderated) {
      script.moderatedAt = timestamp;
    }
    if (nextStatus === ScriptStatus.Archived) {
      script.archivedAt = timestamp;
    }
    script.chainOfCustody.push(this.createCustodyEntry(nextStatus, changedBy, timestamp, update.location ?? script.roomId, update.notes));

    const updated = await this.repository.save(script);
    await this.logStatusChange(scriptId, previousStatus, nextStatus, changedBy, update.reason);
    return updated;
  }

  async detectMissingScripts(examinationId: string) {
    const scripts = await this.repository.findManyByExamination(examinationId);
    return scripts.filter((script) => [ScriptStatus.Issued, ScriptStatus.Distributed, ScriptStatus.Missing].includes(script.status as ScriptStatus));
  }

  async getChainOfCustody(scriptId: string): Promise<CustodyEntry[]> {
    const script = await this.getScriptOrThrow(scriptId);
    return script.chainOfCustody.map((entry) => ({
      ...entry,
      status: entry.status as ScriptStatus,
      changedBy: this.shouldAnonymize(entry.status as ScriptStatus) ? this.hashUserId(entry.changedBy) : entry.changedBy,
    }));
  }

  async getScriptsByExamination(examinationId: string, filters: ScriptQueryDto) {
    return this.repository.getScriptsByExamination(examinationId, filters);
  }

  async getDashboardOverview(filters: Pick<ScriptQueryDto, 'status' | 'fromDate' | 'toDate'> = {}) {
    return this.repository.getDashboardOverview(filters);
  }

  async emergencyFlag(scriptId: string, reason: string) {
    const script = await this.getScriptOrThrow(scriptId);
    const previousStatus = script.status as ScriptStatus;
    const nextStatus = [ScriptStatus.Marked, ScriptStatus.Moderated, ScriptStatus.Disputed].includes(previousStatus)
      ? ScriptStatus.Disputed
      : ScriptStatus.Missing;
    const timestamp = new Date();

    script.status = scriptLifecycleStateMachine.transition(previousStatus, nextStatus);
    script.flaggedReason = reason;
    script.chainOfCustody.push(this.createCustodyEntry(nextStatus, 'system', timestamp, script.roomId, reason));

    const updated = await this.repository.save(script);
    await this.logStatusChange(scriptId, previousStatus, nextStatus, 'system', reason);

    if (script.invigilatorId) {
      await this.repository.createNotification(
        script.invigilatorId,
        nextStatus === ScriptStatus.Missing ? 'Missing script detected' : 'Disputed script detected',
        `Script ${scriptId} has been flagged: ${reason}`,
        { scriptId, examinationId: script.examinationId, status: nextStatus },
      );
    }

    if (nextStatus === ScriptStatus.Missing) {
      domainEventEmitter.emit('exam-script.missing', new ScriptMissingEvent(script.scriptId, script.examinationId, reason));
    }

    return updated;
  }

  private async getScriptOrThrow(scriptId: string) {
    const script = await this.repository.findByScriptId(scriptId);
    if (!script) {
      throw new NotFoundException(`Exam script ${scriptId} was not found.`);
    }

    return script;
  }

  private createCustodyEntry(status: ScriptStatus, changedBy: string, timestamp: Date, location?: string, notes?: string): CustodyEntry {
    return {
      status,
      changedBy,
      timestamp,
      location,
      notes,
    };
  }

  private async logStatusChange(
    scriptId: string,
    previousStatus: ScriptStatus,
    nextStatus: ScriptStatus,
    changedBy: string,
    notes?: string,
  ) {
    await this.repository.createAuditLog({
      userId: changedBy,
      entity: 'ExamScript',
      entityId: scriptId,
      action: 'status-changed',
      previousValue: { status: previousStatus },
      newValue: { status: nextStatus },
      metadata: notes ? { notes } : undefined,
    });

    domainEventEmitter.emit('exam-script.status-changed', new ScriptStatusChangedEvent(scriptId, previousStatus, nextStatus, changedBy));
  }

  private shouldAnonymize(status: ScriptStatus) {
    return [ScriptStatus.Marked, ScriptStatus.Moderated, ScriptStatus.Archived, ScriptStatus.Disputed].includes(status);
  }

  private hashUserId(userId: string) {
    return createHash('sha256').update(userId).digest('hex').slice(0, 12);
  }
}
