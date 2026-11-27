// What an event says happened. Interrupted tool calls say nothing.
import type { PetEvent } from '../events';

export type Outcome = {
  test: 'pass' | 'fail' | null;
  build: 'pass' | 'fail' | null;
  /** A tool or turn failed for a reason other than a failing test. */
  error: boolean;
  commit: boolean;
  push: boolean;
  dangerous: boolean;
};

const NOTHING: Outcome = {
  test: null,
  build: null,
  error: false,
  commit: false,
  push: false,
  dangerous: false,
};

/** Failures that add up towards "sad". An API error ending a turn is not one. */
export function isSetback(event: PetEvent, outcome: Outcome): boolean {
  return outcome.test === 'fail' || (outcome.error && event.kind === 'tool_end');
}

export function readOutcome(event: PetEvent): Outcome {
  const signal = event.signal ?? {};
  if (event.kind === 'tool_start') {
    return { ...NOTHING, dangerous: signal.commandClass === 'dangerous' };
  }
  if (event.kind === 'turn_done') return { ...NOTHING, error: signal.failed === true };
  if (event.kind !== 'tool_end' || signal.interrupted) return NOTHING;

  const ok = signal.failed !== true;
  const test = signal.testResult ?? null;
  const build = signal.buildResult ?? null;
  return {
    ...NOTHING,
    test,
    build,
    error: test !== 'fail' && (!ok || build === 'fail'),
    commit: ok && signal.commandClass === 'git_commit',
    push: ok && signal.commandClass === 'git_push',
  };
}
