// Mood model: personality scaling, baseline, clamping and decay.
import { MOOD } from '../config';
import type { LocalTime } from '../clock';
import type { Personality } from '../petpack';
import { BASELINE } from '../tuning';
import type { Mood } from '../types';

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function clampMood(mood: Mood): Mood {
  return { valence: clamp(mood.valence, -1, 1), energy: clamp(mood.energy, 0, 1) };
}

/** Cheerful pets feel good news more and bad news less; energetic pets excite faster. */
export function scaleDelta(delta: Mood, personality: Personality): Mood {
  const { cheer, energy } = personality;
  const valenceScale = delta.valence < 0 ? 1 - 0.5 * cheer : 0.75 + 0.5 * cheer;
  return {
    valence: delta.valence * valenceScale,
    energy: delta.energy * (0.75 + 0.5 * energy),
  };
}

export function applyDelta(mood: Mood, delta: Mood): Mood {
  return clampMood({
    valence: mood.valence + delta.valence,
    energy: mood.energy + delta.energy,
  });
}

/** Where an awake pet's mood settles. */
export function baselineFor(personality: Personality, local: LocalTime): Mood {
  const night = local.minutes < BASELINE.nightEndMinutes;
  return clampMood({
    valence:
      BASELINE.valenceFloor +
      BASELINE.valencePerCheer * personality.cheer +
      (local.weekend ? BASELINE.weekendValence : 0),
    energy:
      BASELINE.energyFloor +
      BASELINE.energyPerTrait * personality.energy -
      (night ? BASELINE.nightEnergyDrop : 0),
  });
}

function approach(value: number, target: number, ms: number, halfLifeMs: number): number {
  return target + (value - target) * 0.5 ** (Math.max(0, ms) / halfLifeMs);
}

/**
 * Moves mood towards the baseline between `from` and `to`. After `sleepAt` the
 * energy target drops to the sleeping level.
 */
export function decayMood(
  mood: Mood,
  from: number,
  to: number,
  baseline: Mood,
  sleepAt: number,
): Mood {
  const awakeMs = Math.max(0, Math.min(to, sleepAt) - from);
  const asleepMs = Math.max(0, to - Math.max(from, sleepAt));
  const awake = approach(mood.energy, baseline.energy, awakeMs, MOOD.energyHalfLifeMs);
  return clampMood({
    valence: approach(mood.valence, baseline.valence, to - from, MOOD.valenceHalfLifeMs),
    energy: approach(awake, MOOD.sleepEnergyBaseline, asleepMs, MOOD.energyHalfLifeMs),
  });
}
