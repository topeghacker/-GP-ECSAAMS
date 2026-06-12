import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
  ATTENDANCE_SCHEMA_NAME,
  type AttendanceDocument,
  type AttendanceModelDocument,
} from '../database/schemas/attendance.schema';
import {
  EXAMINATION_SCHEMA_NAME,
  type ExaminationDocument,
  type ExaminationModelDocument,
} from '../database/schemas/examinations.schema';
import {
  SEATING_PLAN_SCHEMA_NAME,
  type SeatingPlanDocument,
  type SeatingPlanModelDocument,
} from '../database/schemas/seating-plans.schema';
import {
  STUDENT_SCHEMA_NAME,
  type StudentDocument,
  type StudentModelDocument,
} from '../database/schemas/students.schema';

@Injectable()
export class AttendanceRepository {
  constructor(
    @InjectModel(ATTENDANCE_SCHEMA_NAME)
    private readonly attendanceModel: Model<AttendanceModelDocument>,
    @InjectModel(SEATING_PLAN_SCHEMA_NAME)
    private readonly seatingPlanModel: Model<SeatingPlanModelDocument>,
    @InjectModel(EXAMINATION_SCHEMA_NAME)
    private readonly examinationModel: Model<ExaminationModelDocument>,
    @InjectModel(STUDENT_SCHEMA_NAME)
    private readonly studentModel: Model<StudentModelDocument>,
  ) {}

  findStudentByReference(studentId: string, academicYear: string) {
    return this.studentModel
      .findOne({ studentId, academicYear })
      .select('+examNumber +secretCodeHash')
      .lean<StudentDocument & { id: string }>()
      .exec();
  }

  findStudentByExamNumber(examNumber: string, academicYear?: string) {
    return this.studentModel
      .findOne({ examNumber, ...(academicYear ? { academicYear } : {}) })
      .select('+examNumber +secretCodeHash')
      .lean<StudentDocument & { id: string }>()
      .exec();
  }

  findExaminationById(examinationId: string) {
    return this.examinationModel.findById(examinationId).lean<ExaminationDocument & { id: string }>().exec();
  }

  findAssignmentsForExamination(examinationId: string) {
    return this.seatingPlanModel.find({ examinationId }).lean<Array<SeatingPlanDocument & { id: string }>>().exec();
  }

  async upsertAttendance(filter: { examinationId: string; examNumber: string }, payload: Partial<AttendanceDocument>) {
    return this.attendanceModel
      .findOneAndUpdate(filter, payload, { new: true, upsert: true })
      .lean<AttendanceDocument & { id: string }>()
      .exec();
  }

  bulkUpsertAttendance(operations: Array<{ filter: { examinationId: string; examNumber: string }; update: Partial<AttendanceDocument> }>) {
    return this.attendanceModel.bulkWrite(
      operations.map((operation) => ({
        updateOne: {
          filter: operation.filter,
          update: operation.update,
          upsert: true,
        },
      })),
    );
  }

  findAttendanceByExamination(examinationId: string) {
    return this.attendanceModel.find({ examinationId }).lean<Array<AttendanceDocument & { id: string }>>().exec();
  }

  findAttendanceByRoom(examinationId: string, roomId: string) {
    return this.attendanceModel.find({ examinationId, roomId }).lean<Array<AttendanceDocument & { id: string }>>().exec();
  }

  findStudentAttendance(examNumber: string) {
    return this.attendanceModel.find({ examNumber }).lean<Array<AttendanceDocument & { id: string }>>().exec();
  }
}
