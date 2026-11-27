import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UI } from '../../src/core/config';
import type { Rect } from '../../src/core/ipc';
import { MAIN } from '../../src/main/constants';
import { containsPoint, createClickThrough, toShape } from '../../src/main/window/click-through';
import { createDrag } from '../../src/main/window/drag';
import {
  anchorPosition,
  clampPosition,
  pickArea,
  reseat,
  resizeAround,
  resolveBounds,
  windowSize,
} from '../../src/main/window/geometry';

const primary: Rect = { x: 0, y: 0, width: 1920, height: 1040 };
const left: Rect = { x: -1280, y: 0, width: 1280, height: 984 };
const displays = { primary, all: [primary, left] };
const base = { width: UI.windowWidth, height: UI.windowHeight };

const inside = (bounds: Rect, area: Rect): boolean =>
  bounds.x >= area.x &&
  bounds.y >= area.y &&
  bounds.x + bounds.width <= area.x + area.width &&
  bounds.y + bounds.height <= area.y + area.height;

describe('window size', () => {
  it('grows with scales above one only', () => {
    expect(windowSize(0.5, null, primary)).toEqual(base);
    expect(windowSize(1, null, primary)).toEqual(base);
    expect(windowSize(1.5, null, primary)).toEqual({ width: 540, height: 720 });
  });

  it('makes room for a large pet but never outgrows the screen', () => {
    expect(windowSize(1, { width: 600, height: 100 }, primary).width).toBe(600 + MAIN.petPadding);
    expect(windowSize(2, { width: 5000, height: 5000 }, primary)).toEqual({
      width: 1920,
      height: 1040,
    });
  });
});

describe('placement', () => {
  it.each([
    ['top-left', { x: 16, y: 16 }],
    ['top-right', { x: 1920 - 360 - 16, y: 16 }],
    ['bottom-left', { x: 16, y: 1040 - 480 - 16 }],
    ['bottom-right', { x: 1920 - 360 - 16, y: 1040 - 480 - 16 }],
  ] as const)('anchors %s inside the work area', (anchor, expected) => {
    expect(anchorPosition(anchor, base, primary)).toEqual(expected);
  });

  it('picks the display under the window, or the nearest one', () => {
    expect(pickArea({ x: -900, y: 10, ...base }, displays)).toBe(left);
    expect(pickArea({ x: -100, y: 10, ...base }, displays)).toBe(primary);
    expect(pickArea({ x: -5000, y: 0, ...base }, displays)).toBe(left);
    expect(pickArea({ x: 9000, y: 9000, ...base }, displays)).toBe(primary);
  });

  it('pulls off-screen windows back', () => {
    expect(clampPosition({ x: 9000, y: -50 }, base, displays)).toEqual({ x: 1560, y: 0 });
    expect(clampPosition({ x: -1400, y: 900 }, base, displays)).toEqual({ x: -1280, y: 504 });
    const tiny = { x: 0, y: 0, width: 200, height: 200 };
    expect(clampPosition({ x: 50, y: 50 }, base, { primary: tiny, all: [tiny] })).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('keeps a saved position, on whichever screen it is', () => {
    const settings = { anchor: 'free', scale: 1, windowPosition: { x: -800, y: 100 } } as const;
    expect(resolveBounds(settings, null, displays)).toEqual({ x: -800, y: 100, ...base });
  });

  it('brings the pet back when its monitor is gone', () => {
    const settings = { anchor: 'free', scale: 1, windowPosition: { x: -800, y: 100 } } as const;
    const bounds = resolveBounds(settings, null, { primary, all: [primary] });
    expect(inside(bounds, primary)).toBe(true);
  });

  it('ignores a saved position when anchored, and defaults to the bottom right', () => {
    const anchored = { anchor: 'top-left', scale: 1, windowPosition: { x: 500, y: 500 } } as const;
    expect(resolveBounds(anchored, null, displays)).toMatchObject({ x: 16, y: 16 });
    const fresh = { anchor: 'free', scale: 2, windowPosition: null } as const;
    expect(resolveBounds(fresh, null, displays)).toEqual({
      x: 1920 - 720 - 16,
      y: 1040 - 960 - 16,
      width: 720,
      height: 960,
    });
  });

  it.each([
    ['bottom-right', { x: -80, y: -140 }],
    ['top-left', { x: 100, y: 100 }],
  ] as const)('resizes around the pet in the %s corner', (corner, expected) => {
    const size = { width: 540, height: 720 };
    expect(resizeAround({ x: 100, y: 100, ...base }, size, corner)).toEqual(expected);
  });
});

describe('reseating after a drag', () => {
  const pet = { width: 128, height: 128 };
  /** Where the pet ends up on screen for a window position and corner. */
  const petAt = ({ position, corner }: ReturnType<typeof reseat>) => ({
    x: corner.endsWith('left')
      ? position.x + UI.petInsetX
      : position.x + base.width - UI.petInsetX - pet.width,
    y: corner.startsWith('top')
      ? position.y + UI.petInsetY
      : position.y + base.height - UI.petInsetY - pet.height,
  });
  /** A bottom-right window whose pet sits at the given screen point. */
  const dragged = (x: number, y: number) => ({
    x: x + pet.width + UI.petInsetX - base.width,
    y: y + pet.height + UI.petInsetY - base.height,
    ...base,
  });

  it.each([
    [{ x: 1500, y: 700 }, 'bottom-right'],
    [{ x: 1500, y: 40 }, 'top-right'],
    [{ x: 20, y: 700 }, 'bottom-left'],
    [{ x: 20, y: 40 }, 'top-left'],
  ] as const)('keeps the pet at %o using the %s corner', (spot, corner) => {
    const result = reseat(dragged(spot.x, spot.y), pet, 'bottom-right', displays);
    expect(result.corner).toBe(corner);
    expect(petAt(result)).toEqual(spot);
    expect(inside({ ...result.position, ...base }, primary)).toBe(true);
  });

  it('moves the pet as little as possible when neither layout fits', () => {
    const short = { x: 0, y: 0, width: 1280, height: 672 };
    // 270 is closer to fitting the bottom layout (pet lands at 348) than the top one (196).
    const result = reseat(dragged(1000, 270), pet, 'bottom-right', {
      primary: short,
      all: [short],
    });
    expect(result.corner).toBe('top-right');
    expect(petAt(result).y).toBe(196);
  });

  it('pulls a pet dropped off screen back into view', () => {
    const result = reseat(dragged(5000, -900), pet, 'bottom-right', displays);
    // The window stays on screen, so the pet keeps its inset from the edges.
    expect(petAt(result)).toEqual({ x: 1920 - pet.width - UI.petInsetX, y: UI.petInsetY });
    expect(inside({ ...result.position, ...base }, primary)).toBe(true);
  });
});

function fakeWindow() {
  return {
    isDestroyed: () => false,
    getContentBounds: (): Rect => ({ x: 100, y: 100, width: 360, height: 480 }),
    setIgnoreMouseEvents: vi.fn(),
    setShape: vi.fn(),
  };
}

describe('click-through', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const region = { x: 10, y: 10, width: 50, height: 50 };

  it('hit-tests with half-open edges', () => {
    expect(containsPoint([region], { x: 10, y: 59.9 })).toBe(true);
    expect(containsPoint([region], { x: 60, y: 10 })).toBe(false);
    expect(containsPoint([], { x: 0, y: 0 })).toBe(false);
  });

  it.each(['win32', 'darwin'] as const)('follows the cursor on %s', (platform) => {
    const window = fakeWindow();
    const cursor = { x: 0, y: 0 };
    const clicks = createClickThrough(platform, window, () => cursor);
    clicks.setRegions([region]);
    clicks.start();
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true, { forward: true });
    Object.assign(cursor, { x: 130, y: 130 });
    vi.advanceTimersByTime(MAIN.clickPollMs);
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(false);
    const calls = window.setIgnoreMouseEvents.mock.calls.length;
    vi.advanceTimersByTime(MAIN.clickPollMs * 5);
    expect(window.setIgnoreMouseEvents).toHaveBeenCalledTimes(calls);
    clicks.reset();
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true, { forward: true });
    clicks.stop();
    expect(vi.getTimerCount()).toBe(0);
    expect(window.setShape).not.toHaveBeenCalled();
  });

  it('stays clickable during a drag', () => {
    const window = fakeWindow();
    const clicks = createClickThrough('win32', window, () => ({ x: 0, y: 0 }));
    clicks.start();
    clicks.setDragging(true);
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(false);
    clicks.setDragging(false);
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true, { forward: true });
    clicks.stop();
  });

  it('shapes the window on Linux and never uses an empty shape', () => {
    const window = fakeWindow();
    const clicks = createClickThrough('linux', window, () => ({ x: 0, y: 0 }));
    clicks.start();
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true);
    expect(window.setShape).not.toHaveBeenCalled();
    clicks.setRegions([region]);
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(false);
    expect(window.setShape).toHaveBeenLastCalledWith(toShape([region], base));
    clicks.setRegions([]);
    expect(window.setIgnoreMouseEvents).toHaveBeenLastCalledWith(true);
    expect(window.setShape).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('pads, rounds and clips shape rectangles', () => {
    const pad = MAIN.shapePadding;
    expect(toShape([{ x: 20.4, y: 0, width: 10.2, height: 500 }], base)).toEqual([
      { x: 20 - pad, y: 0, width: 11 + pad * 2, height: 480 },
    ]);
    const unusable = [
      { x: 10, y: 10, width: 0, height: 5 },
      { x: 900, y: 10, width: 5, height: 5 },
    ];
    expect(toShape(unusable, base)).toEqual([]);
  });
});

describe('dragging', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function setup() {
    const cursor = { x: 500, y: 500 };
    const setBounds = vi.fn();
    const onEnd = vi.fn();
    const drag = createDrag({
      getCursor: () => ({ ...cursor }),
      getBounds: () => ({ x: 100, y: 100, ...base }),
      setBounds,
      onEnd,
    });
    return { cursor, setBounds, onEnd, drag };
  }

  it('moves with the cursor and reports the final position once', () => {
    const { cursor, setBounds, onEnd, drag } = setup();
    expect(drag.start()).toBe(true);
    expect(drag.start()).toBe(false);
    Object.assign(cursor, { x: 520, y: 470 });
    vi.advanceTimersByTime(MAIN.dragFrameMs);
    expect(setBounds).toHaveBeenLastCalledWith({ x: 120, y: 70, ...base });
    Object.assign(cursor, { x: 530, y: 470 });
    drag.end();
    drag.end();
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ x: 130, y: 70, ...base }, true);
    expect(drag.isActive()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('notes when nothing moved', () => {
    const { onEnd, setBounds, drag } = setup();
    drag.start();
    drag.end();
    expect(setBounds).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledWith({ x: 100, y: 100, ...base }, false);
  });

  it('ends by itself if dragEnd never comes', () => {
    const { onEnd, drag } = setup();
    drag.start();
    vi.advanceTimersByTime(MAIN.dragMaxMs);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
