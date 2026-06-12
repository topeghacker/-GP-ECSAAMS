import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
  EXAMINATION_SCHEMA_NAME,
  type ExaminationDocument,
  type ExaminationModelDocument,
} from '../database/schemas/examinations.schema';
import {
  ROOM_LAYOUT_SCHEMA_NAME,
  type RoomLayoutDocument,
  type RoomLayoutModelDocument,
} from '../database/schemas/room-layouts.schema';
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
export class SeatingRepository {
  constructor(
    @InjectModel(EXAMINATION_SCHEMA_NAME)
    private readonly examinationModel: Model<ExaminationModelDocument>,
    @InjectModel(STUDENT_SCHEMA_NAME)
    private readonly studentModel: Model<StudentModelDocument>,
    @InjectModel(ROOM_LAYOUT_SCHEMA_NAME)
    private readonly roomLayoutModel: Model<RoomLayoutModelDocument>,
    @InjectModel(SEATING_PLAN_SCHEMA_NAME)
    private readonly seatingPlanModel: Model<SeatingPlanModelDocument>,
  ) {}

  findExaminationById(examinationId: string) {
    return this.examinationModel.findById(examinationId).lean<ExaminationDocument & { id: string }>().exec();
  }

  findStudentsForExamination(examination: ExaminationDocument) {
    return this.studentModel
      .find({
        academicYear: examination.academicYear,
        program: examination.program,
        grade: examination.grade,
        status: 'active',
      })
      .select('+examNumber +secretCodeHash')
      .lean<Array<StudentDocument & { id: string; siblingIds?: string[] }>>()
      .exec();
  }

  findRoomLayout(roomId: string) {
    return this.roomLayoutModel.findOne({ roomId }).lean<RoomLayoutDocument & { id: string }>().exec();
  }

  upsertPlan(filter: { examinationId: string; roomId: string }, payload: Partial<SeatingPlanDocument>) {
    return this.seatingPlanModel
      .findOneAndUpdate(filter, payload, { new: true, upsert: true })
      .lean<SeatingPlanDocument & { id: string }>()
      .exec();
  }

  findPlansByExamination(examinationId: string) {
    return this.seatingPlanModel.find({ examinationId }).lean<Array<SeatingPlanDocument & { id: string }>>().exec();
  }

  findPlanById(planId: string) {
    return this.seatingPlanModel.findById(planId).lean<SeatingPlanDocument & { id: string }>().exec();
  }
}
