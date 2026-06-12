import { HydratedDocument, Schema } from 'mongoose';

export const ROOM_LAYOUT_SCHEMA_NAME = 'RoomLayout';

export interface RoomLayoutDocument {
  roomId: string;
  layoutData: { nodes: unknown[]; edges: unknown[]; metadata?: Record<string, unknown> };
  seatCount: number;
  templateName: string;
  updatedAt: Date;
}

export type RoomLayoutModelDocument = HydratedDocument<RoomLayoutDocument>;

export const RoomLayoutSchema = new Schema<RoomLayoutDocument>(
  {
    roomId: { type: String, required: true, unique: true },
    layoutData: {
      type: new Schema(
        {
          nodes: { type: [Schema.Types.Mixed], default: [] },
          edges: { type: [Schema.Types.Mixed], default: [] },
          metadata: { type: Schema.Types.Mixed, default: {} },
        },
        { _id: false },
      ),
      required: true,
    },
    seatCount: { type: Number, required: true, min: 0 },
    templateName: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'roomLayouts' },
);
