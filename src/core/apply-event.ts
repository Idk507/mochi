// One Claude Code event, from activity to emotion to speech.
import { trackEvent } from './activity/tracker';
import { rollBondDay } from './bond';
import { advance, awakeBaseline, isAsleep, type BrainData } from './brain-state';
import { localTime } from './clock';
import { isSetback, readOutcome } from './emotion/outcome';
import { pulse, wakePulses, type Pulse, type PulseEmotion } from './emotion/pulse';
import { applyReactions, reactionsFor } from './emotion/react';
import { effectsFor } from './effects';
import type { PetEvent } from './events';
import { earnMilestones } from './milestones';
import { candidatesFor, lateNightDue, recapDue, type Moment } from './occasions';
import type { PersistedBrain } from './persisted';
import { recordEvent, rollToday } from './progress';
import type { BrainContext, BrainEffect } from './types';
import { sayIn } from './voice';

/** Waking is a jolt, then joy at seeing you (or whatever the event itself deserves). */
function nextPulses(
  current: readonly Pulse[],
  feeling: PulseEmotion | null,
  woke: boolean,
  now: number,
): readonly Pulse[] {
  if (woke) return wakePulses(now, feeling && feeling !== 'excited' ? feeling : 'happy');
  return feeling ? [pulse(feeling, now)] : current;
}

/** Remembers once-a-day lines, but only when they were really shown. */
function markSaid(saved: PersistedBrain, key: string | undefined, moment: Moment): PersistedBrain {
  if (key === 'lateNight' && lateNightDue(moment)) {
    return { ...saved, lateNightDay: moment.local.day };
  }
  if (key === 'recap' && recapDue(moment)) {
    return { ...saved, today: { ...saved.today, recapShown: true } };
  }
  return saved;
}

export function handleEvent(
  before: BrainData,
  event: PetEvent,
  ctx: BrainContext,
): { brain: BrainData; effects: BrainEffect[] } {
  const brain = advance(before, ctx);
  const { now, personality } = ctx;
  const woke = isAsleep(brain, now);
  const local = localTime(now, ctx.utcOffsetMinutes);
  const rested = woke
    ? { ...brain.saved.mood, energy: awakeBaseline(ctx).energy }
    : brain.saved.mood;
  const rolled = rollToday(rollBondDay({ ...brain.saved, mood: rested }, local.day), local.day);

  const change = trackEvent(brain.sessions, event, now);
  const outcome = readOutcome(event);
  const recorded = recordEvent(rolled, event, outcome, now, local, ctx.utcOffsetMinutes);
  const recentFails = isSetback(event, outcome) ? [...brain.recentFails, now] : brain.recentFails;

  const reactions = reactionsFor({
    event,
    outcome,
    facts: recorded.facts,
    change,
    recentFails: recentFails.length,
    curiosity: personality.curiosity,
  });
  const reacted = applyReactions(recorded.saved, reactions, personality);
  const milestones = earnMilestones(reacted.saved, recorded.facts.greenAfterFails);
  const saved = milestones.saved;

  const session = change.sessions.get(event.sessionId);
  const moment: Moment = {
    event,
    change,
    saved,
    facts: recorded.facts,
    local,
    sessionAgeMs: session ? now - session.startedAt : 0,
    silenceMs: brain.voice.lastSpokeAt === null ? null : now - brain.voice.lastSpokeAt,
    milestones: milestones.earned,
    feeling: reacted.feeling ?? (woke ? 'happy' : null),
    vars: {
      project: event.project,
      tool: event.tool,
      done: session?.todo.counts?.done,
      total: session?.todo.counts?.total,
      streak: saved.streak.days > 1 ? saved.streak.days : undefined,
      commits: saved.today.commits,
      fixed: saved.today.testsFixed,
    },
  };

  const next: BrainData = advance(
    {
      ...brain,
      saved,
      sessions: change.sessions,
      lastActivityAt: now,
      dozed: false,
      recentFails,
      pulses: nextPulses(brain.pulses, reacted.feeling, woke, now),
    },
    ctx,
  );
  const spoken = sayIn(next, candidatesFor(moment), ctx);
  return {
    brain: { ...spoken.brain, saved: markSaid(spoken.brain.saved, spoken.said?.key, moment) },
    effects: effectsFor(event, change),
  };
}
