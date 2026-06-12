export interface RoomAssignment {
  roomId: string;
  capacity: number;
  reservedSeats?: number;
}

export interface InvigilatorAssignment {
  userId: string;
  role: 'lead' | 'assistant' | 'relief';
}

export interface ExaminationRecord {
  id: string;
  title: string;
  academicYear: string;
  program: string;
  grade: string;
  subject: string;
  session: 'AM' | 'PM' | 'EVENING';
  date: Date;
  duration: number;
  venue: string;
  status: 'draft' | 'scheduled' | 'in-progress' | 'completed' | 'archived';
  rooms: RoomAssignment[];
  invigilators: InvigilatorAssignment[];
  conflictFlags: string[];
}
