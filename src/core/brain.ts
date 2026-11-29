// Mochi's brain: the pure API the main process talks to. Every call returns a new state.
import { handleEvent } from './apply-event';
import { handleInteraction } from './apply-interaction';
import { checkIn } from './check-in';
import { advance, isAsleep, newBrain, snapshot, type BrainData } from './brain-state';
import type { PetEvent } from './events';
import type { PersistedBrain } from './persisted';
import type { BrainContext, BrainEffect, Interaction, PetViewState } from './types';
import { finishFocus, startFocus, stopFocus } from './timer';
import { viewOf } from './view';
import { sayIn } from './voice';

/** Opaque and immutable: pass it back in, never look inside. */
export type BrainState = BrainData;
export type BrainResult = { brain: BrainState; effects: BrainEffect[] };

export function createBrain(persisted: PersistedBrain | null, ctx: BrainContext): BrainState {
  return newBrain(persisted, ctx);
}

export function applyEvent(brain: BrainState, event: PetEvent, ctx: BrainContext): BrainResult {
  return handleEvent(brain, event, ctx);
}

export function applyInteraction(
  brain: BrainState,
  interaction: Interaction,
  ctx: BrainContext,
): BrainResult {
  return { brain: handleInteraction(brain, interaction, ctx), effects: [] };
}

/** Call about once a second. */
export function tick(brain: BrainState, ctx: BrainContext): BrainResult {
  const focus = finishFocus(advance(brain, ctx), ctx);
  const next = checkIn(focus.brain, ctx);
  const { effects } = focus;
  if (next.dozed || !isAsleep(next, ctx.now)) return { brain: next, effects };
  const dozing = { ...next, dozed: true };
  const spoken = sayIn(dozing, [{ key: 'sleepy', kind: 'speech', vars: {} }], ctx);
  return { brain: spoken.brain, effects };
}

export function startTimer(brain: BrainState, minutes: number, ctx: BrainContext): BrainState {
  return startFocus(advance(brain, ctx), minutes, ctx);
}

export function stopTimer(brain: BrainState): BrainState {
  return stopFocus(brain);
}

export function deriveView(brain: BrainState, ctx: BrainContext): PetViewState {
  return viewOf(advance(brain, ctx), ctx);
}

export function dismissBubble(brain: BrainState, id: string): BrainState {
  if (brain.voice.bubble?.id !== id) return brain;
  return { ...brain, voice: { ...brain.voice, bubble: null } };
}

export function toPersisted(brain: BrainState): PersistedBrain {
  return snapshot(brain);
}
