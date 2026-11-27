import { describe, expect, it } from 'vitest';
import {
  frameDelayMs,
  frameRect,
  startAnimation,
  stepAnimation,
  stillFrame,
  type Playback,
} from '../../src/renderer/logic/frames';
import { displaySize } from '../../src/renderer/logic/scale';
import { mochiPack } from './helpers';

const pack = mochiPack();

const run = (name: string, steps: number) => {
  let playback: Playback = startAnimation(pack, name);
  const finished: string[] = [];
  for (let i = 0; i < steps; i += 1) {
    const step = stepAnimation(pack, playback);
    playback = step.playback;
    if (step.finished) finished.push(step.finished);
  }
  return { playback, finished };
};

describe('frame stepping', () => {
  it('wraps a looping animation without finishing', () => {
    expect(run('idle', 4)).toEqual({ playback: { name: 'idle', frame: 0 }, finished: [] });
    expect(run('idle', 6).playback.frame).toBe(2);
  });

  it('plays a one-shot once, then moves to next', () => {
    expect(run('blink', 2).playback).toEqual({ name: 'blink', frame: 2 });
    expect(run('blink', 3)).toEqual({ playback: { name: 'idle', frame: 0 }, finished: ['blink'] });
  });

  it('falls back when the pack lacks an animation', () => {
    const rest = Object.fromEntries(
      Object.entries(pack.animations).filter(([name]) => name !== 'dance' && name !== 'happy'),
    );
    expect(startAnimation({ ...pack, animations: rest }, 'dance').name).toBe('idle');
    expect(startAnimation(pack, 'unknown').name).toBe('idle');
  });

  it('locates frames on the sheet and times them from fps', () => {
    const rect = frameRect(pack, { name: 'think', frame: 3 });
    expect(rect).toEqual({ x: 192, y: 128, width: 64, height: 64 });
    expect(frameDelayMs(pack, 'idle')).toBe(250);
  });

  it('picks an expressive frame when motion is reduced', () => {
    expect(stillFrame(pack, 'idle')).toBe(0);
    expect(stillFrame(pack, 'celebrate')).toBe(4);
  });
});

describe('display size', () => {
  const frame = { width: 64, height: 64 };

  it('keeps whole device pixels per art pixel', () => {
    expect(displaySize(frame, 2, 1, 1, true)).toMatchObject({ cssWidth: 128, backingWidth: 128 });
    expect(displaySize(frame, 2, 1, 1.5, true)).toMatchObject({ backingWidth: 192 });
  });

  it('snaps a near-integer ratio', () => {
    // 2 * 1 * 1.1 = 2.2 device pixels per art pixel snaps to 2.
    const size = displaySize(frame, 2, 1, 1.1, true);
    expect(size.backingWidth).toBe(128);
    expect(size.cssWidth).toBeCloseTo(128 / 1.1);
  });

  it('honours sizes between whole ratios', () => {
    expect(displaySize(frame, 2, 0.75, 1, true).cssWidth).toBe(96);
    expect(displaySize(frame, 2, 0.5, 1, true).cssWidth).toBe(64);
    expect(displaySize(frame, 2, 1, 0, false).cssWidth).toBe(128);
  });
});
