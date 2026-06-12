import { InvalidScriptTransitionError, ScriptLifecycleStateMachine, ScriptStatus } from '../lifecycle-state-machine';

describe('ScriptLifecycleStateMachine', () => {
  const stateMachine = new ScriptLifecycleStateMachine();

  it('allows the nominal lifecycle progression', () => {
    expect(stateMachine.transition(ScriptStatus.Created, ScriptStatus.Issued)).toBe(ScriptStatus.Issued);
    expect(stateMachine.transition(ScriptStatus.Issued, ScriptStatus.Distributed)).toBe(ScriptStatus.Distributed);
    expect(stateMachine.transition(ScriptStatus.Distributed, ScriptStatus.Collected)).toBe(ScriptStatus.Collected);
    expect(stateMachine.transition(ScriptStatus.Collected, ScriptStatus.Scanned)).toBe(ScriptStatus.Scanned);
    expect(stateMachine.transition(ScriptStatus.Scanned, ScriptStatus.Marked)).toBe(ScriptStatus.Marked);
    expect(stateMachine.transition(ScriptStatus.Marked, ScriptStatus.Moderated)).toBe(ScriptStatus.Moderated);
    expect(stateMachine.transition(ScriptStatus.Moderated, ScriptStatus.Archived)).toBe(ScriptStatus.Archived);
  });

  it('allows missing from any active state and disputed from marked or moderated', () => {
    expect(stateMachine.transition(ScriptStatus.Issued, ScriptStatus.Missing)).toBe(ScriptStatus.Missing);
    expect(stateMachine.transition(ScriptStatus.Marked, ScriptStatus.Disputed)).toBe(ScriptStatus.Disputed);
    expect(stateMachine.transition(ScriptStatus.Moderated, ScriptStatus.Disputed)).toBe(ScriptStatus.Disputed);
  });

  it('rejects invalid transitions', () => {
    expect(() => stateMachine.transition(ScriptStatus.Created, ScriptStatus.Collected)).toThrow(InvalidScriptTransitionError);
    expect(() => stateMachine.transition(ScriptStatus.Archived, ScriptStatus.Marked)).toThrow(InvalidScriptTransitionError);
    expect(() => stateMachine.transition(ScriptStatus.Distributed, ScriptStatus.Moderated)).toThrow(InvalidScriptTransitionError);
  });
});
