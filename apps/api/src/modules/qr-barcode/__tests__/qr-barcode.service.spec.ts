import { QrBarcodeService } from '../qr-barcode.service';

describe('QrBarcodeService', () => {
  const studentModel = { findOne: jest.fn(), find: jest.fn() };
  const examScriptModel = { findOne: jest.fn() };
  const qrGenerator = { generate: jest.fn() };
  const barcodeGenerator = { generateCode128: jest.fn() };
  const printTemplateService = { generateStudentCards: jest.fn() };
  const auditLogService = { emit: jest.fn() };

  let service: QrBarcodeService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new QrBarcodeService(
      studentModel as never,
      examScriptModel as never,
      qrGenerator as never,
      barcodeGenerator as never,
      printTemplateService as never,
      auditLogService as never,
    );
  });

  it('generates a student qr code', async () => {
    studentModel.findOne.mockReturnValue({ select: () => ({ lean: () => ({ exec: async () => ({ studentId: 's1', examNumber: '1001', secretCodeHash: 'hash', academicYear: '2025-2026' }) }) }) });
    qrGenerator.generate.mockResolvedValue('data:image/png;base64,qr');

    const result = await service.generateStudentQR('s1');

    expect(result.qrCode).toContain('data:image/png;base64');
    expect(qrGenerator.generate).toHaveBeenCalledWith({ en: '1001', sc: 'hash', ay: '2025-2026', ref: 's1' });
  });
});
