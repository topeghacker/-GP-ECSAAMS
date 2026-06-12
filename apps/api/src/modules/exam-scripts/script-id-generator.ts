export interface GeneratedScriptIdentifier {
  scriptId: string;
  year: number;
  sequenceNumber: number;
}

export class ScriptIdGenerator {
  generate(year: number, sequenceNumber: number): GeneratedScriptIdentifier {
    if (!Number.isInteger(year) || year < 2000) {
      throw new Error('A valid four-digit year is required to generate a script identifier.');
    }

    if (!Number.isInteger(sequenceNumber) || sequenceNumber <= 0) {
      throw new Error('Sequence number must be a positive integer.');
    }

    return {
      scriptId: `SCR-${year}-${String(sequenceNumber).padStart(6, '0')}`,
      year,
      sequenceNumber,
    };
  }

  generateBatch(year: number, startSequenceNumber: number, count: number): GeneratedScriptIdentifier[] {
    if (!Number.isInteger(count) || count <= 0) {
      throw new Error('Batch count must be a positive integer.');
    }

    return Array.from({ length: count }, (_, index) => this.generate(year, startSequenceNumber + index));
  }
}

export const scriptIdGenerator = new ScriptIdGenerator();
