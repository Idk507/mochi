// Which parts of the window should catch the mouse. Everything else is click-through.
import type { Rect } from '../../core/ipc';

export type Size = { width: number; height: number };

/** Whole CSS pixels, clipped to the window; null when nothing is left. */
export function toRegion(box: Rect, view: Size): Rect | null {
  const x = Math.max(0, Math.floor(box.x));
  const y = Math.max(0, Math.floor(box.y));
  const right = Math.min(view.width, Math.ceil(box.x + box.width));
  const bottom = Math.min(view.height, Math.ceil(box.y + box.height));
  if (box.width <= 0 || box.height <= 0 || right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}

/** `modal` (an open panel) claims the whole window so that outside clicks can close it. */
export function collectRegions(boxes: (Rect | null)[], view: Size, modal: boolean): Rect[] {
  if (modal) return [{ x: 0, y: 0, width: view.width, height: view.height }];
  return boxes.flatMap((box) => {
    const region = box && toRegion(box, view);
    return region ? [region] : [];
  });
}

export function sameRegions(a: Rect[], b: Rect[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Smallest box, in frame coordinates, holding every visible pixel of the given frames.
 * `cells` are frame origins on the sheet. Faint pixels such as soft shadows are ignored.
 */
export function opaqueBounds(
  rgba: ArrayLike<number>,
  sheetWidth: number,
  frame: Size,
  cells: { x: number; y: number }[],
  minAlpha = 128,
): Rect | null {
  let left = frame.width;
  let top = frame.height;
  let right = 0;
  let bottom = 0;
  for (const cell of cells) {
    for (let y = 0; y < frame.height; y += 1) {
      for (let x = 0; x < frame.width; x += 1) {
        const alpha = rgba[((cell.y + y) * sheetWidth + cell.x + x) * 4 + 3] ?? 0;
        if (alpha < minAlpha) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
  }
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Maps a box in frame pixels onto the on-screen sprite. */
export function scaleWithin(inner: Rect, sprite: Rect, frame: Size): Rect {
  const sx = sprite.width / frame.width;
  const sy = sprite.height / frame.height;
  return {
    x: sprite.x + inner.x * sx,
    y: sprite.y + inner.y * sy,
    width: inner.width * sx,
    height: inner.height * sy,
  };
}
