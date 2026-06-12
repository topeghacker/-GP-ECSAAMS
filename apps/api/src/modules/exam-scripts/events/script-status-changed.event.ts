import { ScriptStatus } from '../lifecycle-state-machine';

export class ScriptStatusChangedEvent {
  readonly type = 'exam-script.status-changed';

  constructor(
    public readonly scriptId: string,
    public readonly previousStatus: ScriptStatus,
    public readonly nextStatus: ScriptStatus,
    public readonly changedBy: string,
    public readonly occurredAt = new Date(),
  ) {}
}
