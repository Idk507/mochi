// Speech director: decides whether to talk, and which line to use.
import { SPEECH } from './config';
import { BOND_LEVEL_IDS, type BondLevelId, type LinePools } from './lines';
import { MEMORY } from './tuning';
import type { Bubble, BubbleKind, BrainContext } from './types';

export type LineVars = Partial<
  Record<
    'project' | 'tool' | 'done' | 'total' | 'streak' | 'userName' | 'commits' | 'fixed',
    string | number
  >
>;

/** Something the pet would like to say, in a line pool. */
export type Candidate = {
  key: string;
  kind: BubbleKind;
  vars: LineVars;
  /** Said as written instead of picking from the pool. */
  text?: string;
};

export type Voice = Readonly<{
  bubble: Bubble | null;
  lastSpokeAt: number | null;
  recentLines: readonly string[];
  seq: number;
}>;

const PLACEHOLDER = /\{([^{}]*)\}/g;

export function cooldownMs(chattiness: number): number {
  const { cooldownQuietPetMs: slow, cooldownMs: mid, cooldownChattyPetMs: fast } = SPEECH;
  return chattiness <= 0.5
    ? slow + (mid - slow) * (chattiness / 0.5)
    : mid + (fast - mid) * ((chattiness - 0.5) / 0.5);
}

export function allowedByMode(kind: BubbleKind, settings: BrainContext['settings']): boolean {
  if (settings.quiet) return false;
  return !settings.focus || kind === 'alert' || kind === 'done';
}

/** Higher bond levels add lines on top of the lower ones. */
export function poolFor(lines: LinePools, key: string, level: BondLevelId): string[] {
  const upTo = BOND_LEVEL_IDS.indexOf(level);
  const pool = BOND_LEVEL_IDS.slice(0, upTo + 1).flatMap((id) => lines[key]?.[id] ?? []);
  return [...new Set(pool)];
}

const hasValue = (vars: LineVars, name: string): boolean => {
  const value = Object.hasOwn(vars, name) ? vars[name as keyof LineVars] : undefined;
  return value !== undefined && value !== '';
};

export function fillable(line: string, vars: LineVars): boolean {
  return [...line.matchAll(PLACEHOLDER)].every((match) => hasValue(vars, match[1] ?? ''));
}

export function fill(line: string, vars: LineVars): string {
  return line.replace(PLACEHOLDER, (_, name: string) => String(vars[name as keyof LineVars]));
}

/** Avoids the last min(10, size - 1) lines used from this pool. */
export function pickLine(
  pool: readonly string[],
  recent: readonly string[],
  rng: () => number,
): string | null {
  const window = Math.min(SPEECH.recentLines, pool.length - 1);
  const used = recent.filter((line) => pool.includes(line));
  const blocked = new Set(window > 0 ? used.slice(-window) : []);
  const open = pool.filter((line) => !blocked.has(line));
  return open[Math.floor(rng() * open.length)] ?? null;
}

function mayInterrupt(voice: Voice, kind: BubbleKind, ctx: BrainContext): boolean {
  if (kind === 'alert') return true;
  // A visible "needs you" bubble is never talked over.
  if (voice.bubble?.kind === 'alert' && voice.bubble.expiresAt > ctx.now) return false;
  // "Done" is a status alert (PRD F4), so small talk must not swallow it.
  if (kind === 'milestone' || kind === 'done' || voice.lastSpokeAt === null) return true;
  return ctx.now - voice.lastSpokeAt >= cooldownMs(ctx.personality.chattiness);
}

function duration(kind: BubbleKind, rng: () => number): number {
  if (kind === 'alert') return SPEECH.alertMs;
  return Math.round(SPEECH.bubbleMinMs + rng() * (SPEECH.bubbleMaxMs - SPEECH.bubbleMinMs));
}

/** Says the first candidate that is allowed right now and has a usable line. */
export function speak(
  voice: Voice,
  candidates: readonly Candidate[],
  level: BondLevelId,
  ctx: BrainContext,
): { voice: Voice; said: Candidate | null } {
  for (const candidate of candidates) {
    const { key, kind, vars } = candidate;
    if (!allowedByMode(kind, ctx.settings) || !mayInterrupt(voice, kind, ctx)) continue;
    const pool = poolFor(ctx.lines, key, level).filter((line) => fillable(line, vars));
    const line = candidate.text ?? pickLine(pool, voice.recentLines, ctx.rng);
    if (line === null) continue;
    const seq = voice.seq + 1;
    const bubble: Bubble = {
      id: `b${ctx.now}-${seq}`,
      text: candidate.text ?? fill(line, vars),
      kind,
      expiresAt: ctx.now + duration(kind, ctx.rng),
    };
    // Written-out text carries project details, so it is not remembered.
    const recentLines = candidate.text
      ? [...voice.recentLines]
      : [...voice.recentLines, line].slice(-MEMORY.lineHistory);
    return { voice: { bubble, lastSpokeAt: ctx.now, recentLines, seq }, said: candidate };
  }
  return { voice, said: null };
}
