import { AttendanceService } from '../attendance.service';

describe('AttendanceService', () => {
  const repository = {
    findStudentByReference: jest.fn(),
    findStudentByExamNumber: jest.fn(),
    findExaminationById: jest.fn(),
    findAssignmentsForExamination: jest.fn(),
    upsertAttendance: jest.fn(),
    bulkUpsertAttendance: jest.fn(),
    findAttendanceByExamination: jest.fn(),
    findAttendanceByRoom: jest.fn(),
    findStudentAttendance: jest.fn(),
  };
  const qrScanner = { decode: jest.fn() };
  const barcodeScanner = { decode: jest.fn() };
  const auditLogService = { emit: jest.fn() };

  let service: AttendanceService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AttendanceService(repository as never, qrScanner as never, barcodeScanner as never, auditLogService as never);
  });

  it('records attendance from a verified QR scan', async () => {
    qrScanner.decode.mockReturnValue({ ref: 's1', ay: '2025-2026', en: '1001', sc: 'hash' });
    repository.findStudentByReference.mockResolvedValue({ studentId: 's1', examNumber: '1001', secretCodeHash: 'hash', academicYear: '2025-2026' });
    repository.findAssignmentsForExamination.mockResolvedValue([{ roomId: 'room-1', assignments: [{ examNumber: '1001', seatNumber: 'A1' }] }]);
    repository.upsertAttendance.mockResolvedValue({ id: 'att-1', examNumber: '1001', status: 'present' });

    const result = await service.scanQR('payload', 'exam-1', 'room-1', 'user-1');

    expect(result.status).toBe('present');
    expect(repository.upsertAttendance).toHaveBeenCalled();
  });

  it('returns computed exam attendance stats', async () => {
    repository.findAttendanceByExamination.mockResolvedValue([{ status: 'present' }, { status: 'absent' }, { status: 'present' }]);

    const result = await service.getExamAttendance('exam-1');

    expect(result.stats.present).toBe(2);
    expect(result.stats.absent).toBe(1);
  });
});
