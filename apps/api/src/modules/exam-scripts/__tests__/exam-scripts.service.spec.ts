import { NotFoundException } from '@nestjs/common';
import { domainEventEmitter } from '../../common/domain-events';
import { ScriptStatus } from '../lifecycle-state-machine';
import { ExamScriptsRepository } from '../exam-scripts.repository';
import { ExamScriptsService } from '../exam-scripts.service';

describe('ExamScriptsService', () => {
  const repository = {
    findExamination: jest.fn(),
    getNextSequenceForYear: jest.fn(),
    createMany: jest.fn(),
    createAuditLog: jest.fn(),
    findByScriptIds: jest.fn(),
    save: jest.fn(),
    findByScriptId: jest.fn(),
    findManyByExamination: jest.fn(),
    getScriptsByExamination: jest.fn(),
    getDashboardOverview: jest.fn(),
    createNotification: jest.fn(),
  } as unknown as jest.Mocked<ExamScriptsRepository>;

  const service = new ExamScriptsService(repository);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(domainEventEmitter, 'emit').mockReturnValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates scripts in a sequential batch with QR and barcode payloads', async () => {
    repository.findExamination.mockResolvedValue({ _id: 'exam-1', title: 'Mathematics Midterm', subject: 'Mathematics' } as never);
    repository.getNextSequenceForYear.mockResolvedValue(12);
    repository.createMany.mockImplementation(async (scripts) => scripts);
    repository.createAuditLog.mockResolvedValue(undefined as never);

    const created = await service.batchCreateScripts('exam-1', 2);

    expect(created).toHaveLength(2);
    expect(created[0].scriptId).toMatch(/^SCR-\d{4}-000013$/);
    expect(created[1].scriptId).toMatch(/^SCR-\d{4}-000014$/);
    expect(created[0].qrCodePayload).toContain('exam-script');
    expect(created[0].barcodePayload).toBe(created[0].scriptId);
    expect(domainEventEmitter.emit).toHaveBeenCalledWith('exam-script.created', expect.anything());
  });

  it('throws when distributing an unknown script', async () => {
    repository.findByScriptId.mockResolvedValue(null);

    await expect(service.distributeScript('SCR-2025-000001', 'EX-0001')).rejects.toThrow(NotFoundException);
  });

  it('flags issued or distributed scripts as missing candidates', async () => {
    repository.findManyByExamination.mockResolvedValue([
      { scriptId: 'A', status: ScriptStatus.Issued },
      { scriptId: 'B', status: ScriptStatus.Distributed },
      { scriptId: 'C', status: ScriptStatus.Collected },
    ] as never);

    const results = await service.detectMissingScripts('exam-1');

    expect(results.map((item) => item.scriptId)).toEqual(['A', 'B']);
  });
});
