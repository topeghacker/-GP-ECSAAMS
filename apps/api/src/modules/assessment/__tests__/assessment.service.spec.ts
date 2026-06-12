import { ForbiddenException } from '@nestjs/common';
import { AnonymizationService } from '../anonymization.service';
import { AssessmentRepository } from '../assessment.repository';
import { AssessmentService } from '../assessment.service';
import { MarkingAssignmentService } from '../marking-assignment.service';

describe('AssessmentService', () => {
  const repository = {
    getAssignmentsForMarker: jest.fn(),
    findScriptContext: jest.fn(),
    createAuditLog: jest.fn(),
    upsertMark: jest.fn(),
    markAssignmentCompleted: jest.fn(),
    getMarksForScript: jest.fn(),
    updateScriptMarked: jest.fn(),
  } as unknown as jest.Mocked<AssessmentRepository>;

  const markingAssignmentService = {
    assignScripts: jest.fn(),
    getAssignment: jest.fn(),
  } as unknown as jest.Mocked<MarkingAssignmentService>;

  const moderationService = {
    analyzeVariance: jest.fn(),
    getCases: jest.fn(),
    resolveCase: jest.fn(),
  } as never;

  const anonymizationService = new AnonymizationService();
  const service = new AssessmentService(repository, anonymizationService, markingAssignmentService, moderationService);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.createAuditLog.mockResolvedValue(undefined as never);
  });

  it('returns only anonymized queue data for a marker', async () => {
    repository.getAssignmentsForMarker.mockResolvedValue([{ scriptId: 'SCR-1', role: 'MarkerA', status: 'Assigned' }] as never);
    repository.findScriptContext.mockResolvedValue({
      scriptId: 'SCR-1',
      examNumber: 'EX-1',
      subject: 'Mathematics',
      examination: { maxMarks: 100 },
      studentId: 'student-1',
      grade: 'Grade 12',
    } as never);

    const queue = await service.getMarkerQueue('marker-1');

    expect(queue[0]).toEqual(
      expect.objectContaining({
        scriptId: 'SCR-1',
        examNumber: 'EX-1',
        subject: 'Mathematics',
        maxMarks: 100,
        assignmentRole: 'MarkerA',
      }),
    );
    expect(queue[0]).not.toHaveProperty('studentId');
    expect(queue[0]).not.toHaveProperty('grade');
  });

  it('validates marks against the subject maximum', async () => {
    markingAssignmentService.getAssignment.mockResolvedValue({ role: 'MarkerA' } as never);
    repository.findScriptContext.mockResolvedValue({
      scriptId: 'SCR-1',
      examNumber: 'EX-1',
      subject: 'Mathematics',
      examination: { maxMarks: 40 },
    } as never);

    await expect(service.submitMarks('SCR-1', 'marker-1', 45)).rejects.toThrow(ForbiddenException);
  });

  it('triggers variance analysis when both markers submit', async () => {
    markingAssignmentService.getAssignment.mockResolvedValue({ role: 'MarkerA' } as never);
    repository.findScriptContext.mockResolvedValue({
      scriptId: 'SCR-1',
      examNumber: 'EX-1',
      subject: 'Mathematics',
      examination: { maxMarks: 100 },
    } as never);
    repository.upsertMark.mockResolvedValue({} as never);
    repository.markAssignmentCompleted.mockResolvedValue(undefined as never);
    repository.getMarksForScript
      .mockResolvedValueOnce([
        { markerRole: 'MarkerA', rawScore: 75 },
        { markerRole: 'MarkerB', rawScore: 55 },
      ] as never)
      .mockResolvedValueOnce([
        { markerRole: 'MarkerA', rawScore: 75 },
        { markerRole: 'MarkerB', rawScore: 55 },
      ] as never);
    repository.updateScriptMarked.mockResolvedValue({} as never);
    moderationService.analyzeVariance.mockResolvedValue({ requiresModeration: true, percentageDifference: 20 });

    const result = await service.submitMarks('SCR-1', 'marker-1', 75, 'Good work');

    expect(moderationService.analyzeVariance).toHaveBeenCalledWith('SCR-1', 75, 55, 'Mathematics');
    expect(result.moderationTriggered).toBe(true);
  });
});
