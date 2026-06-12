export interface StudentIdentity {
  studentId: string;
  academicYear: string;
  campusId: string;
}

export interface StudentEnrollment extends StudentIdentity {
  program: string;
  grade: string;
  section?: string;
  homeroom?: string;
  gender: 'male' | 'female' | 'non-binary' | 'prefer-not-to-say';
  status: 'active' | 'withdrawn' | 'graduated' | 'suspended';
  examNumber: string;
  secretCode: string;
}
