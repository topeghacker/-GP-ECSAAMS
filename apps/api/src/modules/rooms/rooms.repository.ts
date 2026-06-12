import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { FilterQuery, Model, SortOrder } from 'mongoose';
import {
  EXAMINATION_SCHEMA_NAME,
  type ExaminationModelDocument,
} from '../database/schemas/examinations.schema';
import {
  ROOM_LAYOUT_SCHEMA_NAME,
  type RoomLayoutDocument,
  type RoomLayoutModelDocument,
} from '../database/schemas/room-layouts.schema';
import { ROOM_SCHEMA_NAME, type RoomDocument, type RoomModelDocument } from '../database/schemas/rooms.schema';

@Injectable()
export class RoomsRepository {
  constructor(
    @InjectModel(ROOM_SCHEMA_NAME)
    private readonly roomModel: Model<RoomModelDocument>,
    @InjectModel(ROOM_LAYOUT_SCHEMA_NAME)
    private readonly roomLayoutModel: Model<RoomLayoutModelDocument>,
    @InjectModel(EXAMINATION_SCHEMA_NAME)
    private readonly examinationModel: Model<ExaminationModelDocument>,
  ) {}

  createRoom(payload: Partial<RoomDocument>) {
    return this.roomModel.create(payload);
  }

  findRoomById(id: string) {
    return this.roomModel.findById(id).lean<RoomDocument & { id: string }>().exec();
  }

  updateRoom(id: string, payload: Partial<RoomDocument>) {
    return this.roomModel.findByIdAndUpdate(id, payload, { new: true }).lean<RoomDocument & { id: string }>().exec();
  }

  upsertLayout(roomId: string, layoutData: RoomLayoutDocument['layoutData'], seatCount: number, templateName: string) {
    return this.roomLayoutModel
      .findOneAndUpdate(
        { roomId },
        { roomId, layoutData, seatCount, templateName, updatedAt: new Date() },
        { new: true, upsert: true },
      )
      .lean<RoomLayoutDocument & { id: string }>()
      .exec();
  }

  findLayout(roomId: string) {
    return this.roomLayoutModel.findOne({ roomId }).lean<RoomLayoutDocument & { id: string }>().exec();
  }

  findLayoutsByRoomIds(roomIds: string[]) {
    return this.roomLayoutModel.find({ roomId: { $in: roomIds } }).lean<Array<RoomLayoutDocument & { id: string }>>().exec();
  }

  countRooms(filter: FilterQuery<RoomModelDocument>) {
    return this.roomModel.countDocuments(filter).exec();
  }

  findRooms(filter: FilterQuery<RoomModelDocument>, skip: number, limit: number, sort: Record<string, SortOrder>) {
    return this.roomModel.find(filter).sort(sort).skip(skip).limit(limit).lean<Array<RoomDocument & { id: string }>>().exec();
  }

  findAllRooms(filter: FilterQuery<RoomModelDocument>) {
    return this.roomModel.find(filter).lean<Array<RoomDocument & { id: string }>>().exec();
  }

  findBookedRoomIds(date: Date, timeSlot: string) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return this.examinationModel
      .find({ date: { $gte: start, $lt: end }, session: timeSlot })
      .select({ rooms: 1 })
      .lean<Array<{ rooms: Array<{ roomId: string }> }>>()
      .exec();
  }

  findExaminationsByRoomIds(roomIds: string[]) {
    return this.examinationModel
      .find({ 'rooms.roomId': { $in: roomIds } })
      .lean<Array<{ id: string; title: string; session: string; date: Date; rooms: Array<{ roomId: string; capacity: number }> }>>()
      .exec();
  }
}
