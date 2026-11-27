// How long the hook may run, which depends on whether Claude Code is waiting for it.
import { HOOK } from '../core/config';
import type { PetEventKind } from '../core/events';

export type Limits = { deadlineMs: number; postTimeoutMs: number };

/** Must match plugin/hooks/hooks.json: only `SessionEnd` runs without `async`. */
export function limitsFor(kind: PetEventKind): Limits {
  return kind === 'session_end' ? HOOK.waitedFor : HOOK.background;
}
