export enum ScriptStatus {
  Created = 'Created',
  Issued = 'Issued',
  Distributed = 'Distributed',
  Collected = 'Collected',
  Scanned = 'Scanned',
  Marked = 'Marked',
  Moderated = 'Moderated',
  Archived = 'Archived',
  Missing = 'Missing',
  Disputed = 'Disputed',
}

const allowedTransitions: Record<ScriptStatus, ScriptStatus[]> = {
  [ScriptStatus.Created]: [ScriptStatus.Issued, ScriptStatus.Missing],
  [ScriptStatus.Issued]: [ScriptStatus.Distributed, ScriptStatus.Missing],
  [ScriptStatus.Distributed]: [ScriptStatus.Collected, ScriptStatus.Missing],
  [ScriptStatus.Collected]: [ScriptStatus.Scanned, ScriptStatus.Missing],
  [ScriptStatus.Scanned]: [ScriptStatus.Marked, ScriptStatus.Missing],
  [ScriptStatus.Marked]: [ScriptStatus.Moderated, ScriptStatus.Disputed, ScriptStatus.Missing],
  [ScriptStatus.Moderated]: [ScriptStatus.Archived, ScriptStatus.Disputed, ScriptStatus.Missing],
  [ScriptStatus.Archived]: [],
  [ScriptStatus.Missing]: [],
  [ScriptStatus.Disputed]: [ScriptStatus.Moderated, ScriptStatus.Archived],
};

export class InvalidScriptTransitionError extends Error {
  constructor(currentStatus: ScriptStatus, targetStatus: ScriptStatus) {
    super(`Invalid script lifecycle transition from ${currentStatus} to ${targetStatus}.`);
  }
}

export class ScriptLifecycleStateMachine {
  canTransition(currentStatus: ScriptStatus, targetStatus: ScriptStatus): boolean {
    if (currentStatus === targetStatus) {
      return true;
    }

    return allowedTransitions[currentStatus].includes(targetStatus);
  }

  transition(currentStatus: ScriptStatus, targetStatus: ScriptStatus): ScriptStatus {
    if (!this.canTransition(currentStatus, targetStatus)) {
      throw new InvalidScriptTransitionError(currentStatus, targetStatus);
    }

    return targetStatus;
  }

  getAllowedTransitions(status: ScriptStatus): ScriptStatus[] {
    return [...allowedTransitions[status]];
  }
}

export const scriptLifecycleStateMachine = new ScriptLifecycleStateMachine();
