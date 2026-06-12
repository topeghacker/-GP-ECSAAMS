import { AnonymizationService } from '../anonymization.service';

describe('AnonymizationService', () => {
  it('returns only marker-safe script fields', () => {
    const service = new AnonymizationService();

    const anonymized = service.anonymizeForMarker({
      scriptId: 'SCR-2025-000001',
      examNumber: 'EX-2025-00412',
      subject: 'Mathematics',
      examination: { maxMarks: 100 },
      studentId: 'STU-001',
      name: 'Confidential Student',
      section: 'A',
      grade: 'Grade 12',
    } as never);

    expect(anonymized).toEqual({
      scriptId: 'SCR-2025-000001',
      examNumber: 'EX-2025-00412',
      subject: 'Mathematics',
      maxMarks: 100,
    });
    expect(anonymized).not.toHaveProperty('studentId');
    expect(anonymized).not.toHaveProperty('grade');
  });
});
