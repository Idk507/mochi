import {
  applyEvent,
  applyInteraction,
  createBrain,
  deriveView,
  tick,
  toPersisted,
  type BrainState,
} from '../../src/core/brain';
import type { PetEvent, PetEventKind, PetSignal } from '../../src/core/events';
import en from '../../src/core/lines/en.json';
import type { LinePools } from '../../src/core/lines';
import type { PersistedBrain } from '../../src/core/persisted';
import { DEFAULT_PERSONALITY, type Personality } from '../../src/core/petpack';
import { DEFAULT_SETTINGS, type Settings } from '../../src/core/settings';
import type { BrainContext, BrainEffect, Interaction, PetViewState } from '../../src/core/types';

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** A Wednesday morning, UTC. */
export const START = Date.parse('2026-11-25T10:00:00Z');

export type Options = {
  now?: number;
  persisted?: PersistedBrain | null;
  personality?: Partial<Personality>;
  settings?: Partial<Settings>;
  lines?: LinePools;
  offset?: number;
  rng?: () => number;
};

export type Extra = {
  tool?: string;
  signal?: PetSignal;
  session?: string;
  project?: string;
  agentId?: string;
  ts?: number;
};

/** Drives the brain the way the main process does, with a controllable clock. */
export class Pet {
  now: number;
  offset: number;
  settings: Settings;
  personality: Personality;
  lines: LinePools;
  rng: () => number;
  brain: BrainState;

  constructor(options: Options = {}) {
    this.now = options.now ?? START;
    this.offset = options.offset ?? 0;
    this.settings = { ...DEFAULT_SETTINGS, ...options.settings };
    this.personality = { ...DEFAULT_PERSONALITY, ...options.personality };
    this.lines = options.lines ?? en;
    this.rng = options.rng ?? (() => 0);
    this.brain = createBrain(options.persisted ?? null, this.ctx());
  }

  ctx(): BrainContext {
    return {
      now: this.now,
      rng: this.rng,
      utcOffsetMinutes: this.offset,
      personality: this.personality,
      lines: this.lines,
      settings: this.settings,
    };
  }

  wait(ms: number): this {
    this.now += ms;
    return this;
  }

  at(iso: string): this {
    this.now = Date.parse(iso);
    return this;
  }

  event(kind: PetEventKind, extra: Extra = {}): PetEvent {
    return {
      v: 1,
      ts: extra.ts ?? this.now,
      sessionId: extra.session ?? 's1',
      project: extra.project ?? 'my-app',
      kind,
      ...(extra.tool && { tool: extra.tool }),
      ...(extra.agentId && { agentId: extra.agentId }),
      ...(extra.signal && { signal: extra.signal }),
    };
  }

  send(kind: PetEventKind, extra: Extra = {}): BrainEffect[] {
    const result = applyEvent(this.brain, this.event(kind, extra), this.ctx());
    this.brain = result.brain;
    return result.effects;
  }

  start(extra: Extra = {}): BrainEffect[] {
    return this.send('session_start', { signal: { source: 'startup' }, ...extra });
  }

  /** A finished Bash call. */
  ran(signal: PetSignal, extra: Extra = {}): BrainEffect[] {
    return this.send('tool_end', { tool: 'Bash', signal, ...extra });
  }

  passTests(extra: Extra = {}) {
    return this.ran({ commandClass: 'test', testResult: 'pass' }, extra);
  }

  failTests(extra: Extra = {}) {
    return this.ran({ commandClass: 'test', testResult: 'fail', failed: true }, extra);
  }

  touch(interaction: Interaction): void {
    this.brain = applyInteraction(this.brain, interaction, this.ctx()).brain;
  }

  tick(): void {
    this.brain = tick(this.brain, this.ctx()).brain;
  }

  view(): PetViewState {
    return deriveView(this.brain, this.ctx());
  }

  saved(): PersistedBrain {
    return toPersisted(this.brain);
  }
}

/** Persisted memory with the given overrides, for starting mid-story. */
export function memory(overrides: Partial<PersistedBrain> = {}): PersistedBrain {
  return { ...new Pet().saved(), ...overrides };
}
