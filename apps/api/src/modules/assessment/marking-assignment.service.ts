import { Injectable } from '@nestjs/common';
import { AssignMarkerDto } from './dto/assign-marker.dto';
import { AssessmentRepository } from './assessment.repository';

@Injectable()
export class MarkingAssignmentService {
  constructor(private readonly repository: AssessmentRepository) {}

  async assignScripts(payload: AssignMarkerDto) {
    return this.repository.createAssignments(payload.scriptIds, payload.markerAId, payload.markerBId);
  }

  async getAssignment(scriptId: string, markerId: string) {
    return this.repository.findAssignment(scriptId, markerId);
  }
}
