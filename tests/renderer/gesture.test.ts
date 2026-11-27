import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGesture } from '../../src/renderer/logic/gesture';

function setup() {
  const log: string[] = [];
  const gesture = createGesture({
    click: () => log.push('click'),
    doubleClick: () => log.push('double'),
    dragStart: () => log.push('start'),
    dragEnd: () => log.push('end'),
  });
  const tap = () => {
    gesture.down(10, 10);
    gesture.up();
  };
  return { gesture, log, tap };
}

describe('gesture', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('reports a single click only after the double-click window', () => {
    const { log, tap } = setup();
    tap();
    vi.advanceTimersByTime(249);
    expect(log).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(log).toEqual(['click']);
  });

  it('reports a double-click alone', () => {
    const { log, tap } = setup();
    tap();
    vi.advanceTimersByTime(100);
    tap();
    vi.advanceTimersByTime(1000);
    expect(log).toEqual(['double']);
  });

  it('treats slow clicks as two single clicks', () => {
    const { log, tap } = setup();
    tap();
    vi.advanceTimersByTime(300);
    tap();
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['click', 'click']);
  });

  it('ignores jitter of up to 4 px', () => {
    const { gesture, log } = setup();
    gesture.down(0, 0);
    gesture.move(4, 0);
    gesture.up();
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['click']);
  });

  it('turns a longer movement into a drag with no click', () => {
    const { gesture, log } = setup();
    gesture.down(0, 0);
    gesture.move(4, 3);
    gesture.move(40, 30);
    expect(gesture.isDragging()).toBe(true);
    gesture.up();
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['start', 'end']);
  });

  it('ends a drag exactly once on cancel, then release', () => {
    const { gesture, log } = setup();
    gesture.down(0, 0);
    gesture.move(20, 0);
    gesture.cancel();
    gesture.cancel();
    gesture.up();
    expect(log).toEqual(['start', 'end']);
  });

  it('keeps a pending click when capture is lost after release', () => {
    const { gesture, log, tap } = setup();
    tap();
    gesture.cancel();
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['click']);
  });

  it('drops a pending click when the next press becomes a drag', () => {
    const { gesture, log, tap } = setup();
    tap();
    gesture.down(0, 0);
    gesture.move(30, 0);
    gesture.up();
    vi.advanceTimersByTime(300);
    expect(log).toEqual(['start', 'end']);
  });

  it('ignores movement without a press', () => {
    const { gesture, log } = setup();
    gesture.move(100, 100);
    gesture.up();
    expect(log).toEqual([]);
  });
});
