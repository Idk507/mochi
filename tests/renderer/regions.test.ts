import { describe, expect, it } from 'vitest';
import {
  collectRegions,
  opaqueBounds,
  sameRegions,
  scaleWithin,
  toRegion,
} from '../../src/renderer/logic/regions';

const view = { width: 360, height: 480 };

describe('hit regions', () => {
  it('rounds outward and clips to the window', () => {
    expect(toRegion({ x: -3.5, y: 10.4, width: 20, height: 9.2 }, view)).toEqual({
      x: 0,
      y: 10,
      width: 17,
      height: 10,
    });
    expect(toRegion({ x: 350, y: 470, width: 50, height: 50 }, view)).toEqual({
      x: 350,
      y: 470,
      width: 10,
      height: 10,
    });
  });

  it('drops empty and off-screen boxes', () => {
    expect(toRegion({ x: 0, y: 0, width: 0, height: 10 }, view)).toBeNull();
    expect(toRegion({ x: 400, y: 0, width: 10, height: 10 }, view)).toBeNull();
  });

  it('collects what is visible, or the whole window when modal', () => {
    const box = { x: 1, y: 2, width: 3, height: 4 };
    expect(collectRegions([box, null], view, false)).toEqual([box]);
    expect(collectRegions([box], view, true)).toEqual([{ x: 0, y: 0, ...view }]);
    expect(sameRegions([box], [{ ...box }])).toBe(true);
    expect(sameRegions([box], [])).toBe(false);
  });

  it('finds the visible pixels of a sheet, ignoring soft shadows', () => {
    const frame = { width: 4, height: 4 };
    const sheet = new Uint8ClampedArray(8 * 4 * 4);
    const set = (x: number, y: number, alpha: number) => (sheet[(y * 8 + x) * 4 + 3] = alpha);
    set(1, 1, 255);
    set(6, 2, 255); // second frame, local x = 2
    set(0, 3, 48); // shadow
    const cells = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ];
    expect(opaqueBounds(sheet, 8, frame, cells)).toEqual({ x: 1, y: 1, width: 2, height: 2 });
    expect(opaqueBounds(new Uint8ClampedArray(128), 8, frame, cells)).toBeNull();
  });

  it('maps frame pixels onto the sprite on screen', () => {
    const sprite = { x: 100, y: 200, width: 128, height: 128 };
    const inner = { x: 16, y: 32, width: 32, height: 16 };
    expect(scaleWithin(inner, sprite, { width: 64, height: 64 })).toEqual({
      x: 132,
      y: 264,
      width: 64,
      height: 32,
    });
  });
});
