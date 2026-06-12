import { Injectable } from '@nestjs/common';
import { ExamScriptDocument } from '../database/schemas/exam-scripts.schema';
import { AnonymousScriptDto } from './dto/anonymous-script.dto';

export interface MarkerSafeScript extends ExamScriptDocument {
  examination: {
    maxMarks: number;
  };
}

@Injectable()
export class AnonymizationService {
  anonymizeForMarker(script: MarkerSafeScript): AnonymousScriptDto {
    return {
      scriptId: script.scriptId,
      examNumber: script.examNumber ?? 'UNASSIGNED',
      subject: script.subject,
      maxMarks: script.examination.maxMarks,
    };
  }
}
