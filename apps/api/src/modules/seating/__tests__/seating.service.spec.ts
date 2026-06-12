import { SeatingService } from '../seating.service';

describe('SeatingService', () => {
  const repository = {
    findExaminationById: jest.fn(),
    findStudentsForExamination: jest.fn(),
    findRoomLayout: jest.fn(),
    upsertPlan: jest.fn(),
    findPlansByExamination: jest.fn(),
    findPlanById: jest.fn(),
  };
  const orToolsClient = { optimizeSeating: jest.fn() };
  const auditLogService = { emit: jest.fn() };

  let service: SeatingService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SeatingService(repository as never, orToolsClient as never, auditLogService as never);
  });

  it('generates a seating plan and persists assignments', async () => {
    repository.findExaminationById.mockResolvedValue({ id: 'exam-1', academicYear: '2025-2026', program: 'JHS', grade: 'G8', rooms: [{ roomId: 'room-1', capacity: 2 }] });
    repository.findStudentsForExamination.mockResolvedValue([
      { studentId: 's1', examNumber: '1001', grade: 'G8', section: 'A', siblingIds: [] },
      { studentId: 's2', examNumber: '1002', grade: 'G8', section: 'B', siblingIds: [] },
    ]);
    repository.findRoomLayout.mockResolvedValue({ layoutData: { nodes: [
      { id: 'seat-1', data: { seatNumber: 'A1', row: 'A', col: 1, status: 'active' } },
      { id: 'seat-2', data: { seatNumber: 'A2', row: 'A', col: 2, status: 'active' } },
    ] } });
    orToolsClient.optimizeSeating.mockResolvedValue({
      assignments: [
        { studentId: 's1', seatId: 'seat-1' },
        { studentId: 's2', seatId: 'seat-2' },
      ],
      stats: { utilization: 1, violations: 0, score: 1000 },
      feasible: true,
    });
    repository.upsertPlan.mockResolvedValue({ id: 'plan-1', examinationId: 'exam-1', roomId: 'room-1', assignments: [], stats: { utilization: 1, violations: 0, score: 1000 }, feasible: true, generatedAt: new Date() });

    const result = await service.generateSeatingPlan('exam-1', {});

    expect(orToolsClient.optimizeSeating).toHaveBeenCalled();
    expect(repository.upsertPlan).toHaveBeenCalled();
    expect(result.planId).toBe('plan-1');
  });

  it('returns validation success when there are no violations', async () => {
    repository.findPlanById.mockResolvedValue({
      id: 'plan-1',
      assignments: [{ examNumber: '1001', section: 'A', seatId: 'seat-1', studentId: 's1', siblingIds: [] }],
      layoutSnapshot: { nodes: [{ id: 'seat-1', data: { seatNumber: 'A1', row: 'A', col: 1, status: 'active' } }] },
      constraintSnapshot: { separateSection: true, separateSiblings: true, gradeMixing: true, minDistance: 2 },
    });

    const result = await service.validatePlan('plan-1');

    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });
});
