// Hover, click, pet and drag.
import { grantTouchBond, rollBondDay } from './bond';
import { advance, awakeBaseline, isAsleep, type BrainData } from './brain-state';
import { localTime } from './clock';
import { applyDelta, scaleDelta } from './emotion/mood';
import { pulse } from './emotion/pulse';
import { STIMULI, type Stimulus, type StimulusName } from './emotion/stimuli';
import type { BrainContext, Interaction } from './types';
import { sayIn } from './voice';

const TOUCH: Record<Interaction, StimulusName | null> = {
  hover: 'hover',
  click: 'click',
  pet: 'pet',
  drag_start: 'drag',
  drag_end: null,
};

export function handleInteraction(
  before: BrainData,
  interaction: Interaction,
  ctx: BrainContext,
): BrainData {
  const brain = advance(before, ctx);
  const name = TOUCH[interaction];
  if (!name) return brain;
  const stimulus: Stimulus = STIMULI[name];
  const hover = interaction === 'hover';
  const day = localTime(ctx.now, ctx.utcOffsetMinutes).day;

  let saved = rollBondDay(brain.saved, day);
  // Touching a sleeping pet wakes it; merely passing the mouse over it does not.
  if (!hover && isAsleep(brain, ctx.now)) {
    saved = { ...saved, mood: { ...saved.mood, energy: awakeBaseline(ctx).energy } };
  }
  saved = { ...saved, mood: applyDelta(saved.mood, scaleDelta(stimulus, ctx.personality)) };
  if (interaction === 'click' || interaction === 'pet') {
    const touch = interaction === 'click' ? 'clicks' : 'pets';
    saved = grantTouchBond(saved, touch, stimulus.bond ?? 0);
  }
  if (hover) return { ...brain, saved };

  const feeling = stimulus.pulse;
  const touched: BrainData = {
    ...brain,
    saved,
    lastActivityAt: ctx.now,
    dozed: false,
    pulses: feeling ? [pulse(feeling, ctx.now)] : brain.pulses,
  };
  if (!feeling) return touched;
  return sayIn(touched, [{ key: feeling, kind: 'speech', vars: {} }], ctx).brain;
}
