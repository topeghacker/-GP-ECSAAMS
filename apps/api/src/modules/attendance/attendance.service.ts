import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AuditLogService, type AuditActor } from '../audit/audit-log.service';
import { AttendanceRepository } from './attendance.repository';
import { BarcodeScanner } from './barcode-scanner';
import { QrScanner } from './qr-scanner';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly attendanceRepository: AttendanceRepository,
    private readonly qrScanner: QrScanner,
    private readonly barcodeScanner: BarcodeScanner,
    private readonly auditLogService: AuditLogService,
  ) {}

  async scanQR(payload: string, examinationId: string, roomId: string, scannedBy: string, actor?: AuditActor) {
    const decoded = this.qrScanner.decode(payload);
    const student = await this.attendanceRepository.findStudentByReference(decoded.ref, decoded.ay);
    if (!student || student.examNumber !== decoded.en || student.secretCodeHash !== decoded.sc) {
      throw new BadRequestException('QR payload could not be verified.');
    }

    const assignment = await this.resolveAssignment(examinationId, roomId, student.examNumber);
    const attendance = await this.attendanceRepository.upsertAttendance(
      { examinationId, examNumber: student.examNumber },
      {
        examinationId,
        academicYear: student.academicYear,
        studentId: student.studentId,
        examNumber: student.examNumber,
        roomId,
        seatNumber: assignment.seatNumber,
        status: 'present',
        scanMethod: 'qr',
        scannedAt: new Date(),
        scannedBy,
      },
    );

    await this.auditLogService.emit(actor, {
      entity: 'attendance',
      entityId: attendance.id,
      action: 'attendance.qr-scanned',
      metadata: { examinationId, roomId, examNumber: student.examNumber },
    });

    return attendance;
  }

  async scanBarcode(barcodeValue: string, examinationId: string, roomId: string, scannedBy: string, actor?: AuditActor) {
    const examNumber = this.barcodeScanner.decode(barcodeValue);
    const examination = await this.attendanceRepository.findExaminationById(examinationId);
    if (!examination) {
      throw new NotFoundException('Examination not found.');
    }

    const student = await this.attendanceRepository.findStudentByExamNumber(examNumber, examination.academicYear);
    if (!student) {
      throw new NotFoundException('Student not found for barcode.');
    }

    const assignment = await this.resolveAssignment(examinationId, roomId, examNumber);
    const attendance = await this.attendanceRepository.upsertAttendance(
      { examinationId, examNumber },
      {
        examinationId,
        academicYear: student.academicYear,
        studentId: student.studentId,
        examNumber,
        roomId,
        seatNumber: assignment.seatNumber,
        status: 'present',
        scanMethod: 'barcode',
        scannedAt: new Date(),
        scannedBy,
      },
    );

    await this.auditLogService.emit(actor, {
      entity: 'attendance',
      entityId: attendance.id,
      action: 'attendance.barcode-scanned',
      metadata: { examinationId, roomId, examNumber },
    });

    return attendance;
  }

  async markManual(
    examNumber: string,
    examinationId: string,
    status: 'present' | 'absent' | 'late' | 'excused',
    notes: string | undefined,
    markedBy: string,
    roomId?: string,
    actor?: AuditActor,
  ) {
    const examination = await this.attendanceRepository.findExaminationById(examinationId);
    if (!examination) {
      throw new NotFoundException('Examination not found.');
    }

    const student = await this.attendanceRepository.findStudentByExamNumber(examNumber, examination.academicYear);
    if (!student) {
      throw new NotFoundException('Student not found.');
    }

    const assignment = await this.resolveAssignment(examinationId, roomId, examNumber, true);
    const attendance = await this.attendanceRepository.upsertAttendance(
      { examinationId, examNumber },
      {
        examinationId,
        academicYear: examination.academicYear,
        studentId: student.studentId,
        examNumber,
        roomId: roomId ?? assignment.roomId,
        seatNumber: assignment.seatNumber,
        status,
        scanMethod: 'manual',
        scannedAt: new Date(),
        scannedBy: markedBy,
        notes,
      },
    );

    await this.auditLogService.emit(actor, {
      entity: 'attendance',
      entityId: attendance.id,
      action: 'attendance.manual-marked',
      metadata: { examinationId, examNumber, status },
    });

    return attendance;
  }

  async bulkUpdateAttendance(
    updates: Array<{ examNumber: string; examinationId: string; status: 'present' | 'absent' | 'late' | 'excused'; notes?: string; roomId?: string; markedBy: string }>,
    actor?: AuditActor,
  ) {
    const operations = await Promise.all(
      updates.map(async (update) => {
        const examination = await this.attendanceRepository.findExaminationById(update.examinationId);
        if (!examination) {
          throw new NotFoundException(`Examination ${update.examinationId} not found.`);
        }
        const student = await this.attendanceRepository.findStudentByExamNumber(update.examNumber, examination.academicYear);
        if (!student) {
          throw new NotFoundException(`Student ${update.examNumber} not found.`);
        }
        const assignment = await this.resolveAssignment(update.examinationId, update.roomId, update.examNumber, true);
        return {
          filter: { examinationId: update.examinationId, examNumber: update.examNumber },
          update: {
            examinationId: update.examinationId,
            academicYear: examination.academicYear,
            studentId: student.studentId,
            examNumber: update.examNumber,
            roomId: update.roomId ?? assignment.roomId,
            seatNumber: assignment.seatNumber,
            status: update.status,
            scanMethod: 'bulk',
            scannedAt: new Date(),
            scannedBy: update.markedBy,
            notes: update.notes,
          },
        };
      }),
    );

    await this.attendanceRepository.bulkUpsertAttendance(operations);
    await this.auditLogService.emit(actor, {
      entity: 'attendance',
      entityId: 'bulk',
      action: 'attendance.bulk-updated',
      metadata: { count: updates.length },
    });

    return this.getExamAttendance(updates[0]?.examinationId ?? '');
  }

  async getExamAttendance(examinationId: string) {
    const records = await this.attendanceRepository.findAttendanceByExamination(examinationId);
    return {
      examinationId,
      records,
      stats: this.computeStats(records),
    };
  }

  async getRoomAttendance(examinationId: string, roomId: string) {
    const records = await this.attendanceRepository.findAttendanceByRoom(examinationId, roomId);
    return {
      examinationId,
      roomId,
      records,
      stats: this.computeStats(records),
    };
  }

  async getStudentAttendance(examNumber: string, academicYear: string) {
    const records = await this.attendanceRepository.findStudentAttendance(examNumber);
    return records
      .filter((record) => record.academicYear === academicYear)
      .map((record) => ({
        examinationId: record.examinationId,
        examNumber: record.examNumber,
        roomId: record.roomId,
        seatNumber: record.seatNumber,
        status: record.status,
        scannedAt: record.scannedAt,
      }));
  }

  async generateAttendanceReport(examinationId: string) {
    const records = await this.attendanceRepository.findAttendanceByExamination(examinationId);
    const roomMap = new Map<string, number>();
    records.forEach((record) => roomMap.set(record.roomId, (roomMap.get(record.roomId) ?? 0) + 1));
    return {
      examinationId,
      generatedAt: new Date().toISOString(),
      stats: this.computeStats(records),
      rooms: Array.from(roomMap.entries()).map(([roomId, count]) => ({ roomId, count })),
      records,
    };
  }

  private async resolveAssignment(examinationId: string, roomId: string | undefined, examNumber: string, allowUnplanned = false) {
    const plans = await this.attendanceRepository.findAssignmentsForExamination(examinationId);
    const assignment = plans
      .flatMap((plan) =>
        plan.assignments.map((item) => ({
          ...item,
          roomId: plan.roomId,
        })),
      )
      .find((item) => item.examNumber === examNumber && (!roomId || item.roomId === roomId));

    if (!assignment) {
      if (allowUnplanned) {
        return { roomId: roomId ?? 'unassigned', seatNumber: 'UNASSIGNED' };
      }
      throw new NotFoundException('Seat assignment not found for student.');
    }

    return assignment;
  }

  private computeStats(records: Array<{ status: string }>) {
    const totals = { present: 0, absent: 0, late: 0, excused: 0 };
    records.forEach((record) => {
      if (record.status in totals) {
        totals[record.status as keyof typeof totals] += 1;
      }
    });
    const total = records.length;
    return {
      ...totals,
      total,
      attendanceRate: total > 0 ? Number((totals.present / total).toFixed(2)) : 0,
    };
  }
}
