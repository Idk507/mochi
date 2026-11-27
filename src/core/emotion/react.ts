// Turns an event into stimuli and applies them to mood and bond.
import type { ActivityChange } from '../activity/tracker';
import { grantBond } from '../bond';
import { MOOD } from '../config';
import type { PetEvent } from '../events';
import type { PersistedBrain } from '../persisted';
import type { Personality } from '../petpack';
import { isFreshStart, type Facts } from '../progress';
import { applyDelta, scaleDelta } from './mood';
import { isSetback, type Outcome } from './outcome';
import type { PulseEmotion } from './pulse';
import { STIMULI, type StimulusName } from './stimuli';

export type Reaction = { name: StimulusName; factor?: number };

export type Happening = {
  event: PetEvent;
  outcome: Outcome;
  facts: Facts;
  change: ActivityChange;
  /** Failures in the sad window, including this event's. */
  recentFails: number;
  curiosity: number;
};

/** In order: when two reactions pulse, the later one wins. */
export function reactionsFor(happening: Happening): Reaction[] {
  const { event, outcome, facts, change, recentFails, curiosity } = happening;
  const list: Reaction[] = [];
  const add = (name: StimulusName, factor?: number) => list.push({ name, factor });
  // Novelty strengthens curiosity: up to double for a fully curious pet.
  const novelty = 1 + curiosity;

  if (isFreshStart(event)) add(facts.firstStartOfDay ? 'firstSessionOfDay' : 'sessionStart');
  if (event.kind === 'prompt') add('prompt', facts.newProject ? novelty : 1);
  if (event.kind === 'tool_start') {
    if (/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(event.tool ?? '')) add('edit');
    if (facts.newTool) add('newTool', novelty);
  }
  if (outcome.dangerous) add('dangerous');
  if (change.enteredWaiting) add('needsInput');
  // A late-arriving turn_done still counts, even though it no longer changes activity.
  const mainTurn = event.kind === 'turn_done' && event.agentId === undefined;
  if (mainTurn && !outcome.error) add('turnDone');

  if (outcome.test === 'pass') add(facts.relieved ? 'testRelief' : 'testPass');
  if (outcome.test === 'fail') add('testFail');
  if (outcome.error) add('error');
  if (isSetback(event, outcome) && recentFails >= MOOD.sadFailCount) add('repeatedFail');

  if (change.todoCompleted) add('todoDone');
  if (outcome.commit) add('commit');
  if (outcome.push) add('push');
  return list;
}

export function applyReactions(
  saved: PersistedBrain,
  reactions: readonly Reaction[],
  personality: Personality,
): { saved: PersistedBrain; feeling: PulseEmotion | null } {
  let next = saved;
  let feeling: PulseEmotion | null = null;
  for (const { name, factor = 1 } of reactions) {
    const stimulus = STIMULI[name];
    const delta = { valence: stimulus.valence * factor, energy: stimulus.energy * factor };
    next = { ...next, mood: applyDelta(next.mood, scaleDelta(delta, personality)) };
    if (stimulus.bond !== undefined) next = grantBond(next, stimulus.bond);
    feeling = stimulus.pulse ?? feeling;
  }
  return { saved: next, feeling };
}
