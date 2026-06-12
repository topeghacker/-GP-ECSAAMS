import { HydratedDocument, Schema } from 'mongoose';

export const ROOM_SCHEMA_NAME = 'Room';

export interface RoomDocument {
  name: string;
  code: string;
  capacity: number;
  campusId: string;
  floor?: string;
  building?: string;
  status: string;
  layoutTemplate?: string;
}

export type RoomModelDocument = HydratedDocument<RoomDocument>;

export const RoomSchema = new Schema<RoomDocument>(
  {
    name: { type: String, required: true },
    code: { type: String, required: true },
    capacity: { type: Number, required: true, min: 1 },
    campusId: { type: String, required: true },
    floor: { type: String },
    building: { type: String },
    status: { type: String, required: true, default: 'active' },
    layoutTemplate: { type: String },
  },
  { collection: 'rooms' },
);

RoomSchema.index({ campusId: 1, code: 1 }, { unique: true });
