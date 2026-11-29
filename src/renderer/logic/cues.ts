// Decides which effect and chirp a change in the view deserves. Pure.
import type { Emotion, PetViewState } from '../../core/types';

export type EffectName = 'confetti' | 'sparkles' | 'hearts' | 'rain';
export type SoundName = 'needs' | 'done' | 'cheer' | 'timer';
export type Cues = { effects: EffectName[]; sounds: SoundName[] };

const BY_EMOTION: Partial<Record<Emotion, EffectName>> = {
  proud: 'confetti',
  relieved: 'sparkles',
  loved: 'hearts',
  sad: 'rain',
};

const count = (view: PetViewState, activity: 'waiting' | 'done'): number =>
  view.sessions.filter((session) => session.activity === activity).length;

/**
 * Quiet mode silences chirps. Focus mode keeps only "needs you", "done" and the timer, and no
 * effects. Nothing happens on the first view, so a reload never replays old news.
 */
export function cuesFor(
  previous: PetViewState | null,
  next: PetViewState,
  now: number,
  reducedMotion: boolean,
): Cues {
  if (!previous) return { effects: [], sounds: [] };
  const effects: EffectName[] = [];
  const sounds: SoundName[] = [];
  const timerDone =
    previous.timer !== null && next.timer === null && now >= previous.timer.endsAt - 1000;
  const changed = next.emotion !== previous.emotion ? BY_EMOTION[next.emotion] : undefined;
  const milestone = next.bubble?.kind === 'milestone' && next.bubble.id !== previous.bubble?.id;

  if (timerDone || milestone) effects.push('confetti');
  else if (changed) effects.push(changed);

  if (count(next, 'waiting') > count(previous, 'waiting')) sounds.push('needs');
  else if (timerDone) sounds.push('timer');
  else if (count(next, 'done') > count(previous, 'done')) sounds.push('done');
  else if (changed === 'confetti' && !next.focus) sounds.push('cheer');

  const showEffects = next.effects && !next.focus && !next.tucked && !reducedMotion;
  return {
    effects: showEffects ? effects : [],
    sounds: next.sounds && !next.quiet ? sounds : [],
  };
}
