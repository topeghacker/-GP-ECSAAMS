import { HydratedDocument, Schema } from 'mongoose';

export const EXAM_SCRIPT_SCHEMA_NAME = 'ExamScript';

export interface ChainOfCustodyEntryDocument {
  status: string;
  changedBy: string;
  timestamp: Date;
  notes?: string;
  location?: string;
}

export interface ExamScriptDocument {
  scriptId: string;
  examinationId: string;
  examNumber?: string;
  subject: string;
  status: string;
  year: number;
  sequenceNumber: number;
  qrCodePayload: string;
  barcodePayload: string;
  roomId?: string;
  invigilatorId?: string;
  collectedBy?: string;
  scannedBy?: string;
  flaggedReason?: string;
  issuedAt?: Date;
  distributedAt?: Date;
  collectedAt?: Date;
  scannedAt?: Date;
  markedAt?: Date;
  moderatedAt?: Date;
  archivedAt?: Date;
  chainOfCustody: ChainOfCustodyEntryDocument[];
  createdAt: Date;
  updatedAt: Date;
}

export type ExamScriptModelDocument = HydratedDocument<ExamScriptDocument>;

const ChainOfCustodySchema = new Schema<ChainOfCustodyEntryDocument>(
  {
    status: { type: String, required: true },
    changedBy: { type: String, required: true },
    timestamp: { type: Date, required: true },
    notes: { type: String },
    location: { type: String },
  },
  { _id: false },
);

export const ExamScriptSchema = new Schema<ExamScriptDocument>(
  {
    scriptId: { type: String, required: true, unique: true },
    examinationId: { type: String, required: true, index: true },
    examNumber: { type: String },
    subject: { type: String, required: true, index: true },
    status: { type: String, required: true, default: 'Created', index: true },
    year: { type: Number, required: true, index: true },
    sequenceNumber: { type: Number, required: true },
    qrCodePayload: { type: String, required: true },
    barcodePayload: { type: String, required: true },
    roomId: { type: String },
    invigilatorId: { type: String },
    collectedBy: { type: String },
    scannedBy: { type: String },
    flaggedReason: { type: String },
    issuedAt: { type: Date },
    distributedAt: { type: Date },
    collectedAt: { type: Date },
    scannedAt: { type: Date },
    markedAt: { type: Date },
    moderatedAt: { type: Date },
    archivedAt: { type: Date },
    chainOfCustody: { type: [ChainOfCustodySchema], default: [] },
  },
  { collection: 'examScripts', timestamps: true },
);

ExamScriptSchema.index({ year: 1, sequenceNumber: 1 }, { unique: true });
ExamScriptSchema.index({ examinationId: 1, status: 1, createdAt: -1 });
ExamScriptSchema.index({ examinationId: 1, examNumber: 1 }, { sparse: true });
