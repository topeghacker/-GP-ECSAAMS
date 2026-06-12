export interface ExamNumberParams {
  academicYear: string;
  program: string;
  grade: string;
  sequence: number;
}

const normaliseProgram = (program: string) => program.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);

const normaliseGrade = (grade: string) => {
  const match = grade.toUpperCase().match(/^(?:G)?(\d{1,2})$/);
  if (!match) {
    throw new Error('Grade must match G01-G13.');
  }

  return `G${match[1].padStart(2, '0')}`;
};

export const generateExamNumber = ({ academicYear, program, grade, sequence }: ExamNumberParams) => {
  if (!/^\d{4}$/.test(academicYear)) {
    throw new Error('Academic year must be a four-digit year.');
  }

  if (sequence < 0 || sequence > 999999) {
    throw new Error('Sequence must be between 0 and 999999.');
  }

  const formattedProgram = normaliseProgram(program);
  if (!formattedProgram) {
    throw new Error('Program code must contain at least one alphanumeric character.');
  }

  return `GP-${academicYear}-${formattedProgram}-${normaliseGrade(grade)}-${sequence
    .toString()
    .padStart(6, '0')}`;
};
