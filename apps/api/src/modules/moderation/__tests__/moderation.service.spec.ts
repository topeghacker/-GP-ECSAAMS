import { ModerationService } from '../moderation.service';

describe('ModerationService', () => {
  const repository = {
    getScriptContext: jest.fn(),
    getThresholdPercentage: jest.fn(),
    findCaseByScriptId: jest.fn(),
    createModerationCase: jest.fn(),
    createNotification: jest.fn(),
    createAuditLog: jest.fn(),
    listCases: jest.fn(),
    findCaseById: jest.fn(),
    saveCase: jest.fn(),
    upsertFinalMark: jest.fn(),
    markScriptModerated: jest.fn(),
    getMarksForScripts: jest.fn(),
  } as never;

  const service = new ModerationService(repository);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.createAuditLog.mockResolvedValue(undefined);
    repository.createNotification.mockResolvedValue(undefined);
    repository.upsertFinalMark.mockResolvedValue(undefined);
    repository.markScriptModerated.mockResolvedValue(undefined);
  });

  it('creates a moderation case when variance exceeds the configured threshold', async () => {
    repository.getScriptContext.mockResolvedValue({ script: { examinationId: 'exam-1' }, maxMarks: 100 });
    repository.getThresholdPercentage.mockResolvedValue(10);
    repository.findCaseByScriptId.mockResolvedValue(null);
    repository.createModerationCase.mockResolvedValue({ _id: 'case-1', toObject: () => ({ id: 'case-1' }) });

    const report = await service.analyzeVariance('SCR-1', 82, 60, 'Mathematics');

    expect(report.requiresModeration).toBe(true);
    expect(repository.createModerationCase).toHaveBeenCalledWith(
      expect.objectContaining({ scriptId: 'SCR-1', examinationId: 'exam-1', subject: 'Mathematics' }),
    );
  });

  it('resolves a case using the average when requested', async () => {
    const caseDocument = {
      scriptId: 'SCR-1',
      subject: 'Mathematics',
      markerAScore: 80,
      markerBScore: 60,
      save: jest.fn(),
    };
    repository.findCaseById.mockResolvedValue(caseDocument);
    repository.saveCase.mockImplementation(async (value: typeof caseDocument) => ({ ...value, finalScore: 70 }));

    const resolved = await service.resolveCase('case-1', {
      resolutionType: 'UseAverage',
      moderatorId: 'moderator-1',
    });

    expect(repository.upsertFinalMark).toHaveBeenCalledWith(expect.objectContaining({ rawScore: 70, markerRole: 'Final' }));
    expect(resolved).toEqual(expect.objectContaining({ finalScore: 70 }));
  });

  it('builds dashboard metrics including urgent pending cases', async () => {
    repository.listCases.mockResolvedValue([
      {
        subject: 'Mathematics',
        status: 'Pending',
        percentageDifference: 18,
        createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000),
      },
      {
        subject: 'English',
        status: 'Resolved',
        percentageDifference: 8,
        createdAt: new Date(),
      },
    ]);

    const dashboard = await service.getModerationDashboard('coordinator-1');

    expect(dashboard.totalFlaggedCases).toBe(2);
    expect(dashboard.pendingOver48Hours).toBe(1);
    expect(dashboard.resolutionRate).toBe(50);
  });
});
