import { describe, expect, it } from 'vitest';
import { localTime } from '../../src/core/clock';
import { MOOD } from '../../src/core/config';
import { deriveEmotion, type LabelInput } from '../../src/core/emotion/label';
import { baselineFor, clampMood, decayMood, scaleDelta } from '../../src/core/emotion/mood';
import { activePulse, pulse, wakePulses } from '../../src/core/emotion/pulse';
import { DEFAULT_PERSONALITY } from '../../src/core/petpack';
import { memory, MINUTE, Pet, START } from './helpers';

const neutral = { cheer: 0.5, energy: 0.5, chattiness: 0.5, curiosity: 0.5 };
const base = { valence: 0.2, energy: 0.5 };
const never = Number.MAX_SAFE_INTEGER;

describe('decay', () => {
  it('halves the distance to the baseline in one half-life', () => {
    const mood = { valence: 1, energy: 1 };
    const valence = decayMood(mood, 0, MOOD.valenceHalfLifeMs, base, never).valence;
    expect(valence).toBeCloseTo(0.6, 10);
    expect(decayMood(mood, 0, MOOD.energyHalfLifeMs, base, never).energy).toBeCloseTo(0.75, 10);
  });

  it('converges to the baseline, however the time is sliced', () => {
    let mood = { valence: -1, energy: 1 };
    for (let t = 0; t < 60 * MINUTE; t += 1000) mood = decayMood(mood, t, t + 1000, base, never);
    expect(mood.valence).toBeCloseTo(base.valence, 3);
    expect(mood.energy).toBeCloseTo(base.energy, 3);
    const once = decayMood({ valence: -1, energy: 1 }, 0, 6 * MINUTE, base, 3 * MINUTE);
    let sliced = { valence: -1, energy: 1 };
    for (let t = 0; t < 6 * MINUTE; t += 1000) {
      sliced = decayMood(sliced, t, t + 1000, base, 3 * MINUTE);
    }
    expect(sliced.energy).toBeCloseTo(once.energy, 10);
  });

  it('drops energy towards 0.1 once asleep, and ignores a clock that goes back', () => {
    const slept = decayMood({ valence: 0, energy: 0.5 }, 0, 60 * MINUTE, base, 0);
    expect(slept.energy).toBeCloseTo(MOOD.sleepEnergyBaseline, 6);
    expect(decayMood(base, 1000, 0, base, never)).toEqual(base);
  });
});

describe('personality and baseline', () => {
  it('lets a cheerful pet be hurt less by failures', () => {
    const delta = { valence: -0.25, energy: 0.1 };
    const cheerful = scaleDelta(delta, { ...neutral, cheer: 1 });
    const gloomy = scaleDelta(delta, { ...neutral, cheer: 0 });
    expect(cheerful.valence).toBeCloseTo(-0.125);
    expect(gloomy.valence).toBeCloseTo(-0.25);
  });

  it('scales good news by cheer and arousal by energy', () => {
    const delta = { valence: 0.4, energy: 0.2 };
    expect(scaleDelta(delta, { ...neutral, cheer: 1, energy: 1 })).toEqual({
      valence: 0.5,
      energy: 0.25,
    });
    expect(scaleDelta(delta, { ...neutral, cheer: 0, energy: 0 }).valence).toBeCloseTo(0.3);
  });

  it('shows the difference through the brain', () => {
    const [cheerful, gloomy] = [1, 0].map((cheer) => {
      const pet = new Pet({ personality: { cheer }, persisted: memory() });
      const before = pet.view().mood.valence;
      pet.failTests();
      return before - pet.view().mood.valence;
    });
    expect(cheerful!).toBeLessThan(gloomy!);
  });

  it('reacts more strongly to new things when curious', () => {
    const [curious, dull] = [1, 0].map((curiosity) => {
      const pet = new Pet({ personality: { curiosity } });
      const before = pet.view().mood.energy;
      pet.send('prompt');
      return pet.view().mood.energy - before;
    });
    expect(curious!).toBeCloseTo(dull! * 2);
  });

  it('settles from personality, night and weekend', () => {
    const day = baselineFor(DEFAULT_PERSONALITY, localTime(START, 0));
    const night = baselineFor(DEFAULT_PERSONALITY, localTime(START, -8 * 60));
    const saturday = baselineFor(
      DEFAULT_PERSONALITY,
      localTime(Date.parse('2026-11-28T10:00Z'), 0),
    );
    expect(night.energy).toBeLessThan(day.energy);
    expect(saturday.valence).toBeGreaterThan(day.valence);
    expect(clampMood({ valence: 3, energy: -1 })).toEqual({ valence: 1, energy: 0 });
  });
});

describe('pulses and labels', () => {
  const input: LabelInput = {
    activities: ['working', 'thinking'],
    pulses: [pulse('proud', 0)],
    asleep: true,
    mood: { valence: -0.9, energy: 0.05 },
    now: 0,
  };

  it('follows the priority order', () => {
    expect(deriveEmotion({ ...input, activities: ['waiting'] })).toBe('alert');
    expect(deriveEmotion(input)).toBe('proud');
    const calm = { ...input, pulses: [] };
    expect(deriveEmotion(calm)).toBe('sleepy');
    const awake = { ...calm, asleep: false };
    expect(deriveEmotion(awake)).toBe('sleepy');
    const rested = { ...awake, mood: { valence: -0.9, energy: 0.5 } };
    expect(deriveEmotion(rested)).toBe('focused');
    expect(deriveEmotion({ ...rested, activities: ['thinking'] })).toBe('curious');
    expect(deriveEmotion({ ...rested, activities: [] })).toBe('worried');
    expect(deriveEmotion({ ...rested, activities: [], mood: base })).toBe('content');
  });

  it('expires pulses and queues the wake pair', () => {
    expect(activePulse([pulse('happy', 0)], 2999)).toBe('happy');
    expect(activePulse([pulse('happy', 0)], 3000)).toBeNull();
    const woke = wakePulses(0, 'happy');
    expect(activePulse(woke, 999)).toBe('startled');
    expect(activePulse(woke, 1000)).toBe('happy');
  });
});
