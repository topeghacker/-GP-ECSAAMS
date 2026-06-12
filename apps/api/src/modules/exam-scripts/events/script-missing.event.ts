export class ScriptMissingEvent {
  readonly type = 'exam-script.missing';

  constructor(
    public readonly scriptId: string,
    public readonly examinationId: string,
    public readonly reason: string,
    public readonly occurredAt = new Date(),
  ) {}
}
