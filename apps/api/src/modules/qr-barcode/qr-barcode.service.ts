import { PassThrough } from 'node:stream';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import archiver from 'archiver';
import { AuditLogService, type AuditActor } from '../audit/audit-log.service';
import {
  EXAM_SCRIPT_SCHEMA_NAME,
  type ExamScriptDocument,
  type ExamScriptModelDocument,
} from '../database/schemas/exam-scripts.schema';
import {
  STUDENT_SCHEMA_NAME,
  type StudentDocument,
  type StudentModelDocument,
} from '../database/schemas/students.schema';
import { BarcodeGenerator } from './barcode-generator';
import { PrintTemplateService } from './print-template';
import { QrGenerator } from './qr-generator';

@Injectable()
export class QrBarcodeService {
  constructor(
    @InjectModel(STUDENT_SCHEMA_NAME)
    private readonly studentModel: Model<StudentModelDocument>,
    @InjectModel(EXAM_SCRIPT_SCHEMA_NAME)
    private readonly examScriptModel: Model<ExamScriptModelDocument>,
    private readonly qrGenerator: QrGenerator,
    private readonly barcodeGenerator: BarcodeGenerator,
    private readonly printTemplateService: PrintTemplateService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async generateStudentQR(studentId: string, actor?: AuditActor) {
    const student = await this.studentModel.findOne({ studentId }).select('+examNumber +secretCodeHash').lean<StudentDocument & { id: string }>().exec();
    if (!student) {
      throw new NotFoundException('Student not found.');
    }

    const dataUrl = await this.qrGenerator.generate({
      en: student.examNumber,
      sc: student.secretCodeHash,
      ay: student.academicYear,
      ref: student.studentId,
    });

    await this.auditLogService.emit(actor, {
      entity: 'studentQr',
      entityId: student.studentId,
      action: 'qr.generated',
      metadata: { academicYear: student.academicYear },
    });

    return { studentId, qrCode: dataUrl };
  }

  async generateScriptQR(scriptId: string, actor?: AuditActor) {
    const script = await this.examScriptModel.findOne({ scriptId }).lean<ExamScriptDocument & { id: string }>().exec();
    if (!script) {
      throw new NotFoundException('Exam script not found.');
    }

    const dataUrl = await this.qrGenerator.generate({
      scriptId: script.scriptId,
      examinationId: script.examinationId,
      subject: script.subject,
    });

    await this.auditLogService.emit(actor, {
      entity: 'scriptQr',
      entityId: script.scriptId,
      action: 'script.qr.generated',
      metadata: { examinationId: script.examinationId },
    });

    return { scriptId, qrCode: dataUrl };
  }

  async generateCode128Barcode(data: string, label?: string, actor?: AuditActor) {
    const barcode = this.barcodeGenerator.generateCode128(data, label);
    await this.auditLogService.emit(actor, {
      entity: 'barcode',
      entityId: data,
      action: 'barcode.generated',
      metadata: { label },
    });
    return { data, label: label ?? data, barcode };
  }

  async batchGenerateStudentQRs(studentIds: string[], actor?: AuditActor) {
    const items = await Promise.all(studentIds.map((studentId) => this.generateStudentQR(studentId, actor)));
    return {
      filename: 'student-qrs.zip',
      zip: await this.createZip(items.map((item) => ({ name: `${item.studentId}.png`, dataUrl: item.qrCode }))),
    };
  }

  async batchGenerateBarcodes(entities: Array<{ data: string; label: string }>, actor?: AuditActor) {
    const items = await Promise.all(entities.map((entity) => this.generateCode128Barcode(entity.data, entity.label, actor)));
    return {
      filename: 'barcodes.zip',
      zip: await this.createZip(items.map((item) => ({ name: `${item.data}.png`, dataUrl: item.barcode }))),
    };
  }

  async generatePrintTemplate(studentIds: string[], template = 'student-card', actor?: AuditActor) {
    const students = await this.studentModel
      .find({ studentId: { $in: studentIds } })
      .select('+examNumber +secretCodeHash')
      .lean<Array<StudentDocument & { id: string }>>()
      .exec();

    const cards = await Promise.all(
      students.map(async (student) => ({
        name: student.studentId,
        examNumber: student.examNumber,
        reference: student.studentId,
        qrDataUrl: (await this.generateStudentQR(student.studentId, actor)).qrCode,
        barcodeDataUrl: (await this.generateCode128Barcode(student.examNumber, student.examNumber, actor)).barcode,
      })),
    );

    const pdf = await this.printTemplateService.generateStudentCards(cards);
    await this.auditLogService.emit(actor, {
      entity: 'printTemplate',
      entityId: template,
      action: 'print-template.generated',
      metadata: { count: cards.length, template },
    });

    return { filename: `${template}.pdf`, pdf };
  }

  private async createZip(files: Array<{ name: string; dataUrl: string }>) {
    const archive = archiver('zip', { zlib: { level: 9 } });
    const stream = new PassThrough();
    const chunks: Buffer[] = [];
    stream.on('data', (chunk) => chunks.push(chunk as Buffer));

    const completed = new Promise<Buffer>((resolve, reject) => {
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      archive.on('error', reject);
    });

    archive.pipe(stream);
    files.forEach((file) => {
      archive.append(Buffer.from(file.dataUrl.split(',')[1], 'base64'), { name: file.name });
    });
    await archive.finalize();
    return completed;
  }
}
