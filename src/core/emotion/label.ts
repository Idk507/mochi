// Turns mood, pulses and activity into one discrete emotion.
import { MOOD } from '../config';
import type { ActivityState, Emotion, Mood } from '../types';
import { activePulse, type Pulse } from './pulse';

export type LabelInput = {
  activities: readonly ActivityState[];
  pulses: readonly Pulse[];
  asleep: boolean;
  mood: Mood;
  now: number;
};

/** First match wins. */
export function deriveEmotion({ activities, pulses, asleep, mood, now }: LabelInput): Emotion {
  if (activities.includes('waiting')) return 'alert';
  const active = activePulse(pulses, now);
  if (active) return active;
  if (asleep || mood.energy < MOOD.sleepyEnergy) return 'sleepy';
  if (activities.includes('working')) return 'focused';
  if (activities.includes('thinking')) return 'curious';
  if (mood.valence < MOOD.worriedValence) return 'worried';
  return 'content';
}
