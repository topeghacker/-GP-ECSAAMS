import { z } from 'zod';

export const studentSchema = z.object({
  studentId: z.string().min(3).max(64),
  academicYear: z.string().regex(/^\d{4}$/),
  program: z.string().min(2).max(10),
  grade: z.string().regex(/^G\d{2}$/),
  section: z.string().max(20).optional(),
  homeroom: z.string().max(50).optional(),
  gender: z.enum(['male', 'female', 'non-binary', 'prefer-not-to-say']),
  status: z.enum(['active', 'withdrawn', 'graduated', 'suspended']).default('active'),
  campusId: z.string().min(2).max(64),
  importBatch: z.string().max(64).optional(),
  duplicateOf: z.string().max(64).optional(),
});

export type StudentInput = z.infer<typeof studentSchema>;
