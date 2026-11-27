// A tiny particle simulation for confetti, hearts, sparkles and rain. Pure.
import type { EffectName } from './cues';
import type { Size } from './regions';

export type Shape = 'square' | 'heart' | 'spark' | 'drop' | 'cloud';

export type Particle = {
  shape: Shape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  /** Seconds lived and allowed. A negative age waits before appearing. */
  age: number;
  life: number;
  size: number;
  color: string;
};

type Recipe = { count: number; make: (rng: () => number, stage: Size, i: number) => Particle };

const between = (rng: () => number, low: number, high: number) => low + rng() * (high - low);
const pick = (rng: () => number, colors: string[]) =>
  colors[Math.floor(rng() * colors.length)] ?? '#ffffff';

const RECIPES: Record<EffectName, Recipe> = {
  confetti: {
    count: 46,
    make: (rng, { width, height }) => ({
      shape: 'square',
      x: width / 2,
      y: height * 0.55,
      vx: between(rng, -110, 110),
      vy: between(rng, -220, -80),
      gravity: 260,
      age: 0,
      life: between(rng, 1.1, 1.8),
      size: between(rng, 3, 6),
      color: pick(rng, ['#ff5d8f', '#ffd23f', '#46d39a', '#52a8ff', '#b58cff']),
    }),
  },
  sparkles: {
    count: 16,
    make: (rng, { width, height }, i) => ({
      shape: 'spark',
      x: between(rng, width * 0.2, width * 0.8),
      y: between(rng, height * 0.25, height * 0.8),
      vx: 0,
      vy: -14,
      gravity: 0,
      age: -i * 0.05,
      life: between(rng, 0.5, 0.9),
      size: between(rng, 3, 6),
      color: pick(rng, ['#ffe680', '#ffffff', '#9fe8ff']),
    }),
  },
  hearts: {
    count: 9,
    make: (rng, { width, height }, i) => ({
      shape: 'heart',
      x: between(rng, width * 0.3, width * 0.7),
      y: height * 0.6,
      vx: between(rng, -18, 18),
      vy: between(rng, -70, -40),
      gravity: 0,
      age: -i * 0.12,
      life: between(rng, 1, 1.5),
      size: between(rng, 7, 11),
      color: pick(rng, ['#ff5d8f', '#ff8fb3', '#ff3d6e']),
    }),
  },
  // A small cloud with a gentle shower: sympathy, never blame.
  rain: {
    count: 27,
    make: (rng, { width, height }, i) =>
      i === 0
        ? {
            shape: 'cloud',
            x: width / 2,
            y: height * 0.2,
            vx: 0,
            vy: 0,
            gravity: 0,
            age: 0,
            life: 2.6,
            size: 44,
            color: '#aebbd0',
          }
        : {
            shape: 'drop',
            x: width / 2 + between(rng, -26, 26),
            y: height * 0.24,
            vx: 0,
            vy: between(rng, 60, 90),
            gravity: 60,
            age: -i * 0.07,
            life: 0.8,
            size: between(rng, 4, 6),
            color: '#6fb4ff',
          },
  },
};

export function burst(effect: EffectName, rng: () => number, stage: Size): Particle[] {
  const { count, make } = RECIPES[effect];
  return Array.from({ length: count }, (_, i) => make(rng, stage, i));
}

/** Advances every particle and drops the finished ones. */
export function step(particles: readonly Particle[], seconds: number): Particle[] {
  return particles.flatMap((p) => {
    const age = p.age + seconds;
    if (age >= p.life) return [];
    if (age < 0) return [{ ...p, age }];
    const vy = p.vy + p.gravity * seconds;
    return [{ ...p, age, vy, x: p.x + p.vx * seconds, y: p.y + vy * seconds }];
  });
}
