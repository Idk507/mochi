import { describe, expect, it } from 'vitest';
import { baseAnimation, createDirector, type Scene } from '../../src/renderer/logic/director';
import { RENDER } from '../../src/renderer/logic/timings';
import { mochiPack, view } from './helpers';

const pack = mochiPack();
const scene = (changes: Partial<Scene> = {}): Scene => ({
  pack,
  view: view(),
  dragging: false,
  reducedMotion: false,
  ...changes,
});
const waiting = { emotion: 'alert', activity: 'waiting' } as const;

describe('animation choice', () => {
  it('follows the emotion map', () => {
    expect(baseAnimation(scene({ view: view({ emotion: 'proud' }) }))).toBe('celebrate');
    expect(baseAnimation(scene({ view: view({ emotion: 'sleepy' }) }))).toBe('sleep');
    expect(baseAnimation(scene({ view: null }))).toBe('idle');
  });

  it('shows dragged while dragging', () => {
    expect(baseAnimation(scene({ dragging: true }))).toBe('dragged');
  });

  it('waves at first, then waits calmly', () => {
    expect(baseAnimation(scene({ view: view(waiting) }))).toBe('wave');
    expect(baseAnimation(scene({ view: view({ ...waiting, waitingCalm: true }) }))).toBe('idle');
  });

  it('still reacts to affection during a calm wait', () => {
    const loved = view({ ...waiting, emotion: 'loved', waitingCalm: true });
    expect(baseAnimation(scene({ view: loved }))).toBe('loved');
  });
});

describe('director', () => {
  it('starts an animation only when the scene changes', () => {
    const director = createDirector(() => 0.99);
    expect(director.update(scene(), 0)).toBe('idle');
    expect(director.update(scene(), 10)).toBeNull();
    expect(director.update(scene({ view: view({ emotion: 'happy' }) }), 20)).toBe('happy');
    director.reset();
    expect(director.update(scene({ view: view({ emotion: 'happy' }) }), 30)).toBe('happy');
  });

  it('dances sometimes, only when unlocked and happy or proud', () => {
    const happy = view({ emotion: 'happy', danceUnlocked: true });
    expect(createDirector(() => 0).update(scene({ view: happy }), 0)).toBe('dance');
    expect(createDirector(() => 0.99).update(scene({ view: happy }), 0)).toBe('happy');
    const locked = view({ emotion: 'happy' });
    expect(createDirector(() => 0).update(scene({ view: locked }), 0)).toBe('happy');
    const still = scene({ view: happy, reducedMotion: true });
    expect(createDirector(() => 0).update(still, 0)).toBe('happy');
  });

  it('blinks every 3 to 7 seconds while idle', () => {
    const director = createDirector(() => 0.5);
    director.update(scene(), 0);
    expect(director.tick(scene(), 'idle', 4999)).toBeNull();
    expect(director.tick(scene(), 'idle', 5000)).toBe('blink');
    expect(director.tick(scene(), 'idle', 5100)).toBeNull();
    expect(director.tick(scene(), 'idle', 10_000)).toBe('blink');
  });

  it('postpones blinking while something else plays', () => {
    const director = createDirector(() => 0);
    director.update(scene(), 0);
    expect(director.tick(scene(), 'work', 2900)).toBeNull();
    expect(director.tick(scene(), 'idle', 3000)).toBeNull();
    expect(director.tick(scene(), 'idle', 5900)).toBe('blink');
  });

  it('replays a one-shot reaction a limited number of times', () => {
    const director = createDirector(() => 0.99);
    const happy = scene({ view: view({ emotion: 'happy' }) });
    director.update(happy, 0);
    let now = 0;
    for (let i = 0; i < RENDER.maxEncores; i += 1) {
      director.finished('happy', now);
      now += RENDER.encoreDelayMs;
      expect(director.tick(happy, 'idle', now)).toBe('happy');
    }
    director.finished('happy', now);
    expect(director.tick(happy, 'idle', now + RENDER.encoreDelayMs)).toBeNull();
  });

  it('never blinks with reduced motion', () => {
    const director = createDirector(() => 0);
    const still = scene({ reducedMotion: true });
    director.update(still, 0);
    expect(director.tick(still, 'idle', 60_000)).toBeNull();
  });
});
