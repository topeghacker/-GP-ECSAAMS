export class ScriptCreatedEvent {
  readonly type = 'exam-script.created';

  constructor(
    public readonly scriptId: string,
    public readonly examinationId: string,
    public readonly occurredAt = new Date(),
  ) {}
}
