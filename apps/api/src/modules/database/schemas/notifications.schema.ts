import { HydratedDocument, Schema } from 'mongoose';

export const NOTIFICATION_SCHEMA_NAME = 'Notification';

export interface NotificationDocument {
  userId: string;
  type: string;
  channel: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  status: string;
  readAt?: Date;
  createdAt: Date;
}

export type NotificationModelDocument = HydratedDocument<NotificationDocument>;

export const NotificationSchema = new Schema<NotificationDocument>(
  {
    userId: { type: String, required: true },
    type: { type: String, required: true },
    channel: { type: String, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    status: { type: String, required: true, default: 'queued' },
    readAt: { type: Date },
    createdAt: { type: Date, default: Date.now },
  },
  { collection: 'notifications' },
);

NotificationSchema.index({ userId: 1, status: 1, createdAt: -1 });
