// Per-session activity data.
import type { PetEvent } from '../events';
import { emptyTodo, type TodoState } from './todo';
import { newTurn, type Turn } from './turn';

/** `error` is not a base state: it is a short overlay on top of one. */
export type BaseState = 'idle' | 'thinking' | 'working' | 'waiting' | 'done';

export type Waiting = {
  tool: string | null;
  /** Set when a subagent asked. */
  agentId: string | null;
  /** State to return to after a subagent's request is resolved. */
  resume: BaseState;
  /** Event timestamp of the request. */
  ts: number;
};

export type Session = Readonly<{
  sessionId: string;
  project: string;
  base: BaseState;
  baseSince: number;
  /** Tool names currently running on the main thread, oldest first. */
  inflight: readonly string[];
  waiting: Waiting | null;
  error: { since: number; until: number } | null;
  /** Newest event timestamp that was allowed to change activity. */
  newestTs: number;
  startedAt: number;
  lastEventAt: number;
  endedAt: number | null;
  todo: TodoState;
  /** Counts since the last prompt. */
  turn: Turn;
  /** The newest running tool, in words. */
  doing: { label: string; since: number } | null;
}>;

export function newSession(event: PetEvent, now: number): Session {
  return {
    sessionId: event.sessionId,
    project: event.project,
    base: 'idle',
    baseSince: now,
    inflight: [],
    waiting: null,
    error: null,
    newestTs: 0,
    startedAt: now,
    lastEventAt: now,
    endedAt: null,
    todo: emptyTodo(),
    turn: newTurn(now),
    doing: null,
  };
}
