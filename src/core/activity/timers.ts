// Time-driven changes: expiry, timeouts and session removal.
import { ACTIVITY } from '../config';
import type { ActivityState } from '../types';
import type { BaseState, Session } from './session';

const STALE_MS: Partial<Record<BaseState, number>> = {
  thinking: ACTIVITY.thinkingStaleMs,
  working: ACTIVITY.workingStaleMs,
  waiting: ACTIVITY.waitingStaleMs,
};

/** Returns null when the session should be forgotten. Safe to call repeatedly. */
export function advanceSession(session: Session, now: number): Session | null {
  if (session.endedAt !== null && now - session.endedAt >= ACTIVITY.endedRemoveMs) return null;
  if (now - session.lastEventAt >= ACTIVITY.sessionDropMs) return null;

  let next = session;
  if (next.error && now >= next.error.until) next = { ...next, error: null };

  if (next.base === 'done' && now - next.baseSince >= ACTIVITY.doneToIdleMs) {
    return { ...next, base: 'idle', baseSince: next.baseSince + ACTIVITY.doneToIdleMs };
  }
  const limit = STALE_MS[next.base];
  if (limit !== undefined && now - next.lastEventAt >= limit) {
    const baseSince = next.lastEventAt + limit;
    return { ...next, base: 'idle', baseSince, inflight: [], waiting: null };
  }
  return next;
}

/** What the session is shown as: waiting beats a visible error, which beats the base state. */
export function activityOf(session: Session, now: number): ActivityState {
  if (session.base === 'waiting') return 'waiting';
  if (session.error && now < session.error.until) return 'error';
  return session.base;
}
