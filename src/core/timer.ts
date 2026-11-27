// The focus timer: a cosy countdown the pet keeps with you. Stopping early is always fine.
import type { BrainData } from './brain-state';
import { FOCUS_TIMER } from './config';
import { pulse } from './emotion/pulse';
import type { BrainContext, BrainEffect } from './types';
import { sayIn } from './voice';

export function startFocus(brain: BrainData, minutes: number, ctx: BrainContext): BrainData {
  const length = Math.min(FOCUS_TIMER.maxMinutes, Math.max(1, Math.round(minutes)));
  const timer = { minutes: length, endsAt: ctx.now + length * 60_000 };
  const next = { ...brain, timer, lastActivityAt: ctx.now, dozed: false };
  return sayIn(next, [{ key: 'timerStart', kind: 'speech', vars: {} }], ctx).brain;
}

export function stopFocus(brain: BrainData): BrainData {
  return brain.timer ? { ...brain, timer: null } : brain;
}

/** Celebrates a timer that has run out. Does nothing otherwise. */
export function finishFocus(
  brain: BrainData,
  ctx: BrainContext,
): { brain: BrainData; effects: BrainEffect[] } {
  const { timer } = brain;
  if (!timer || ctx.now < timer.endsAt) return { brain, effects: [] };
  const cheered = {
    ...brain,
    timer: null,
    lastActivityAt: ctx.now,
    dozed: false,
    pulses: [pulse('proud', ctx.now), ...brain.pulses],
  };
  const spoken = sayIn(cheered, [{ key: 'timerDone', kind: 'done', vars: {} }], ctx);
  const effect: BrainEffect = {
    type: 'notify',
    reason: 'timer',
    title: 'Focus time complete',
    body: `${timer.minutes} minutes done. Nice work.`,
    sessionId: '',
  };
  return { brain: spoken.brain, effects: [effect] };
}
