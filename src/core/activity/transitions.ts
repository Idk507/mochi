// The activity state machine: how one event changes one session.
import { ACTIVITY } from '../config';
import type { PetEvent, PetEventKind } from '../events';
import type { BaseState, Session, Waiting } from './session';

const STATEFUL: readonly PetEventKind[] = [
  'session_start',
  'session_end',
  'prompt',
  'tool_start',
  'tool_end',
  'needs_input',
  'turn_done',
];
const REVIVING: readonly PetEventKind[] = ['session_start', 'prompt', 'tool_start', 'needs_input'];

function enter(session: Session, base: BaseState, now: number): Session {
  return session.base === base ? session : { ...session, base, baseSince: now };
}

function without(tools: readonly string[], tool: string | null | undefined): readonly string[] {
  const index = tool ? tools.lastIndexOf(tool) : -1;
  return index < 0 ? tools : tools.filter((_, i) => i !== index);
}

const busy = (session: Session): BaseState => (session.inflight.length ? 'working' : 'thinking');

const errorFrom = (now: number) => ({ since: now, until: now + ACTIVITY.errorShowMs });

function ask(session: Session, event: PetEvent, now: number): Session {
  const current = session.waiting;
  const agentId = event.agentId ?? null;
  const request: Waiting = {
    tool: event.tool ?? null,
    agentId,
    resume: session.base,
    ts: event.ts,
  };
  if (!current) return enter({ ...session, waiting: request }, 'waiting', now);
  // The newest request that names a tool wins, if it comes from the same asker or the
  // main thread. A repeat without a tool (a late notification) changes nothing.
  const takesOver = agentId === current.agentId || agentId === null;
  if (!request.tool || !takesOver) return session;
  return { ...session, waiting: { ...request, resume: current.resume } };
}

/** Subagent events never change state, apart from asking for input and getting it. */
function applyAgent(session: Session, event: PetEvent, now: number): Session {
  if (event.kind === 'needs_input') {
    if (event.ts < session.newestTs) return session;
    return ask({ ...session, newestTs: event.ts, endedAt: null }, event, now);
  }
  const waiting = session.waiting;
  if (event.kind !== 'tool_end' || !waiting || waiting.agentId !== event.agentId) return session;
  if (event.ts < waiting.ts) return session;
  const resume = waiting.resume === 'working' ? busy(session) : waiting.resume;
  const newestTs = Math.max(session.newestTs, event.ts);
  return enter({ ...session, waiting: null, newestTs }, resume, now);
}

function toolStart(session: Session, event: PetEvent, now: number): Session {
  const tool = event.tool ?? 'Tool';
  if (session.waiting?.agentId) {
    return { ...session, inflight: [...session.inflight, tool] };
  }
  // A newer tool means the one we were asking about was answered (perhaps denied).
  const open = session.waiting ? without(session.inflight, session.waiting.tool) : session.inflight;
  return enter({ ...session, inflight: [...open, tool], waiting: null }, 'working', now);
}

function toolEnd(session: Session, event: PetEvent, now: number): Session {
  const failed = event.signal?.failed === true && event.signal.interrupted !== true;
  const next: Session = {
    ...session,
    inflight: without(session.inflight, event.tool),
    error: failed ? errorFrom(now) : session.error,
  };
  const waiting = next.waiting;
  if (!waiting) return enter(next, busy(next), now);
  const answered = waiting.agentId === null && (!waiting.tool || waiting.tool === event.tool);
  return answered ? enter({ ...next, waiting: null }, busy(next), now) : next;
}

function turnDone(session: Session, event: PetEvent, now: number): Session {
  const failed = event.signal?.failed === true;
  return {
    ...session,
    inflight: [],
    waiting: null,
    base: 'done',
    // After a failed turn, "done" starts once the error has been shown.
    baseSince: failed ? now + ACTIVITY.errorShowMs : now,
    error: failed ? errorFrom(now) : session.error,
  };
}

const cleared = { inflight: [], waiting: null, error: null } as const;

export function applyTransition(session: Session, event: PetEvent, now: number): Session {
  if (event.agentId !== undefined) return applyAgent(session, event, now);
  if (!STATEFUL.includes(event.kind) || event.ts < session.newestTs) return session;
  if (session.endedAt !== null && !REVIVING.includes(event.kind)) return session;
  const live: Session = { ...session, newestTs: event.ts, endedAt: null };
  switch (event.kind) {
    case 'session_start':
      return enter({ ...live, ...cleared }, 'idle', now);
    case 'prompt':
      return enter({ ...live, ...cleared }, 'thinking', now);
    case 'tool_start':
      return toolStart(live, event, now);
    case 'tool_end':
      return toolEnd(live, event, now);
    case 'needs_input':
      return ask(live, event, now);
    case 'turn_done':
      return turnDone(live, event, now);
    case 'session_end':
      return enter(
        { ...live, ...cleared, endedAt: now },
        live.base === 'done' ? 'done' : 'idle',
        now,
      );
    default:
      return session;
  }
}
