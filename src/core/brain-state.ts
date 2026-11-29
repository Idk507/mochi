// The brain's data, how it is created and saved, and how time passes for it.
import { advanceSessions, anyWaiting, type Sessions } from './activity/tracker';
import { localTime } from './clock';
import { MOOD } from './config';
import { baselineFor, clampMood, decayMood } from './emotion/mood';
import type { Pulse } from './emotion/pulse';
import type { PersistedBrain } from './persisted';
import type { Voice } from './speech';
import type { BrainContext, FocusTimer, Mood } from './types';

export type BrainData = Readonly<{
  /** Everything that survives a restart. */
  saved: PersistedBrain;
  /** When the mood was last decayed to. */
  moodAt: number;
  /** Last session event or touch; drives sleep. */
  lastActivityAt: number;
  /** Set once the pet has dozed off, so it only says so once. */
  dozed: boolean;
  pulses: readonly Pulse[];
  /** Times of recent failures, for the "sad" reaction. */
  recentFails: readonly number[];
  sessions: Sessions;
  voice: Omit<Voice, 'recentLines'>;
  /** Not saved: a restart simply ends it. */
  timer: FocusTimer | null;
  /** The long task already mentioned, so each gets one check-in. */
  checkedIn: string;
}>;

export function awakeBaseline(ctx: BrainContext): Mood {
  return baselineFor(ctx.personality, localTime(ctx.now, ctx.utcOffsetMinutes));
}

function freshMemory(mood: Mood): PersistedBrain {
  return {
    mood,
    bond: 0,
    bondDay: { day: '', gained: 0, clicks: 0, pets: 0 },
    streak: { days: 0, lastDay: '' },
    milestones: [],
    stats: { testsPassed: 0, testsFailed: 0, commits: 0, sessions: 0 },
    today: { day: '', commits: 0, testsPassed: 0, testsFixed: 0, recapShown: false },
    lateNightDay: '',
    greetingDay: '',
    seenProjects: [],
    seenTools: [],
    lastTestFailed: false,
    failRun: 0,
    recentLines: [],
  };
}

export function newBrain(persisted: PersistedBrain | null, ctx: BrainContext): BrainData {
  const saved = persisted
    ? { ...structuredClone(persisted), mood: clampMood(persisted.mood) }
    : freshMemory(awakeBaseline(ctx));
  return {
    saved,
    moodAt: ctx.now,
    lastActivityAt: ctx.now,
    dozed: false,
    pulses: [],
    recentFails: [],
    sessions: new Map(),
    voice: { bubble: null, lastSpokeAt: null, seq: 0 },
    timer: null,
    checkedIn: '',
  };
}

export function snapshot(brain: BrainData): PersistedBrain {
  return structuredClone(brain.saved);
}

/** Asleep after a long quiet spell, unless a session is still asking for help. */
export function isAsleep(brain: BrainData, now: number): boolean {
  return now - brain.lastActivityAt >= MOOD.sleepAfterIdleMs && !anyWaiting(brain.sessions);
}

/** Applies everything that happens just because time passed. */
export function advance(brain: BrainData, ctx: BrainContext): BrainData {
  const { now } = ctx;
  const sessions = advanceSessions(brain.sessions, now);
  const mood = decayMood(
    brain.saved.mood,
    brain.moodAt,
    now,
    awakeBaseline(ctx),
    brain.lastActivityAt + MOOD.sleepAfterIdleMs,
  );
  const { bubble } = brain.voice;
  const gone =
    bubble !== null &&
    (now >= bubble.expiresAt || (bubble.kind === 'alert' && !anyWaiting(sessions)));
  return {
    ...brain,
    saved: { ...brain.saved, mood },
    moodAt: Math.max(brain.moodAt, now),
    sessions,
    pulses: brain.pulses.filter((p) => p.end > now),
    recentFails: brain.recentFails.filter((at) => now - at < MOOD.sadWindowMs),
    voice: gone ? { ...brain.voice, bubble: null } : brain.voice,
  };
}
