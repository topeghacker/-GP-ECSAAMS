export interface VarianceAnalysisResult {
  scriptId: string;
  subject: string;
  markerAScore: number;
  markerBScore: number;
  absoluteDifference: number;
  percentageDifference: number;
  threshold: number;
  thresholdPercentage: number;
  maxMarks: number;
  requiresModeration: boolean;
}

export class VarianceAnalyzer {
  analyze(input: {
    scriptId: string;
    subject: string;
    markerAScore: number;
    markerBScore: number;
    maxMarks: number;
    thresholdPercentage: number;
  }): VarianceAnalysisResult {
    const absoluteDifference = Math.abs(input.markerAScore - input.markerBScore);
    const percentageDifference = input.maxMarks === 0 ? 0 : Number(((absoluteDifference / input.maxMarks) * 100).toFixed(2));
    const threshold = Number(((input.maxMarks * input.thresholdPercentage) / 100).toFixed(2));

    return {
      scriptId: input.scriptId,
      subject: input.subject,
      markerAScore: input.markerAScore,
      markerBScore: input.markerBScore,
      absoluteDifference,
      percentageDifference,
      threshold,
      thresholdPercentage: input.thresholdPercentage,
      maxMarks: input.maxMarks,
      requiresModeration: percentageDifference > input.thresholdPercentage,
    };
  }
}

export const varianceAnalyzer = new VarianceAnalyzer();
