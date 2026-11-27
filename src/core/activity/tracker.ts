// All sessions together: routing events and building the aggregate view.
import { ACTIVITY } from '../config';
import type { PetEvent } from '../events';
import { ACTIVITY_STATES, type SessionView, type Todo } from '../types';
import { newSession, type Session } from './session';
import { activityOf, advanceSession } from './timers';
import { applyTodo } from './todo';
import { applyTransition } from './transitions';

export type Sessions = ReadonlyMap<string, Session>;

export type ActivityChange = {
  sessions: Sessions;
  /** The session started waiting with this event. */
  enteredWaiting: boolean;
  /** Set when this event ended a turn. */
  turnEnded: 'ok' | 'failed' | null;
  todoCompleted: Todo | null;
};

export function advanceSessions(sessions: Sessions, now: number): Sessions {
  const next = new Map<string, Session>();
  for (const [id, session] of sessions) {
    const advanced = advanceSession(session, now);
    if (advanced) next.set(id, advanced);
  }
  return next;
}

export function trackEvent(sessions: Sessions, event: PetEvent, now: number): ActivityChange {
  const known = sessions.get(event.sessionId);
  const quiet = { enteredWaiting: false, turnEnded: null, todoCompleted: null };
  if (!known && event.kind === 'session_end') return { sessions, ...quiet };

  const before = known ?? newSession(event, now);
  const moved = applyTransition(before, event, now);
  const todo = applyTodo(moved.todo, event);
  const after: Session = {
    ...moved,
    todo: todo.state,
    project: event.project,
    lastEventAt: Math.max(moved.lastEventAt, now),
  };
  const ended =
    event.kind === 'turn_done' && event.agentId === undefined && moved !== before
      ? event.signal?.failed
        ? 'failed'
        : 'ok'
      : null;
  return {
    sessions: new Map(sessions).set(event.sessionId, after),
    enteredWaiting: before.base !== 'waiting' && after.base === 'waiting',
    turnEnded: ended,
    todoCompleted: todo.completed,
  };
}

function toView(session: Session, now: number): SessionView {
  const activity = activityOf(session, now);
  let tool: string | null = null;
  if (activity === 'working') tool = session.inflight.at(-1) ?? null;
  if (activity === 'waiting') tool = session.waiting?.tool ?? null;
  const since = activity === 'error' && session.error ? session.error.since : session.baseSince;
  return {
    sessionId: session.sessionId,
    project: session.project,
    activity,
    tool,
    since,
    lastEventAt: session.lastEventAt,
    todo: session.todo.counts,
  };
}

const rank = (view: SessionView): number => ACTIVITY_STATES.indexOf(view.activity);

/** Sorted by activity priority, then most recent. */
export function sessionViews(sessions: Sessions, now: number): SessionView[] {
  return [...sessions.values()]
    .map((session) => toView(session, now))
    .sort((a, b) => rank(a) - rank(b) || b.lastEventAt - a.lastEventAt);
}

export function anyWaiting(sessions: Sessions): boolean {
  return [...sessions.values()].some((session) => session.base === 'waiting');
}

/** True once even the newest wait is old enough for a calm pose. */
export function isWaitingCalm(views: readonly SessionView[], now: number): boolean {
  const waits = views.filter((view) => view.activity === 'waiting');
  return waits.length > 0 && waits.every((view) => now - view.since >= ACTIVITY.waitingCalmMs);
}
