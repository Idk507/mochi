// Lets clicks pass through the window everywhere except the renderer's hit regions.
import type { Rect } from '../../core/ipc';
import { MAIN } from '../constants';
import type { Point } from './geometry';

/** The parts of BrowserWindow used here. */
export type ClickTarget = {
  isDestroyed(): boolean;
  getContentBounds(): Rect;
  setIgnoreMouseEvents(ignore: boolean, options?: { forward: boolean }): void;
  setShape(rects: Rect[]): void;
};

export type ClickThrough = {
  setRegions(regions: Rect[]): void;
  setDragging(dragging: boolean): void;
  /** Call when the window is shown. */
  start(): void;
  /** Call when the window is hidden. */
  stop(): void;
  /** Forget the regions, for a renderer that is reloading. */
  reset(): void;
};

export function containsPoint(regions: Rect[], point: Point): boolean {
  return regions.some(
    ({ x, y, width, height }) =>
      point.x >= x && point.x < x + width && point.y >= y && point.y < y + height,
  );
}

/** Integer rectangles for setShape, padded and clipped to the window. */
export function toShape(regions: Rect[], size: { width: number; height: number }): Rect[] {
  return regions.flatMap((region) => {
    if (region.width <= 0 || region.height <= 0) return [];
    const x = Math.max(0, Math.floor(region.x - MAIN.shapePadding));
    const y = Math.max(0, Math.floor(region.y - MAIN.shapePadding));
    const right = Math.min(size.width, Math.ceil(region.x + region.width + MAIN.shapePadding));
    const bottom = Math.min(size.height, Math.ceil(region.y + region.height + MAIN.shapePadding));
    return right > x && bottom > y ? [{ x, y, width: right - x, height: bottom - y }] : [];
  });
}

/**
 * Windows and macOS: poll the cursor and toggle mouse pass-through. Polling works even when
 * event forwarding does not (for example while an elevated window has focus on Windows).
 */
function pollingClickThrough(window: ClickTarget, getCursor: () => Point): ClickThrough {
  let regions: Rect[] = [];
  let dragging = false;
  let ignoring: boolean | null = null;
  let timer: NodeJS.Timeout | null = null;

  const apply = (ignore: boolean): void => {
    if (ignore === ignoring || window.isDestroyed()) return;
    ignoring = ignore;
    if (ignore) window.setIgnoreMouseEvents(true, { forward: true });
    else window.setIgnoreMouseEvents(false);
  };
  const update = (): void => {
    if (window.isDestroyed()) return;
    const cursor = getCursor();
    const bounds = window.getContentBounds();
    const local = { x: cursor.x - bounds.x, y: cursor.y - bounds.y };
    apply(!dragging && !containsPoint(regions, local));
  };

  return {
    setRegions(next) {
      regions = next;
      update();
    },
    setDragging(next) {
      dragging = next;
      update();
    },
    start() {
      ignoring = null;
      update();
      timer ??= setInterval(update, MAIN.clickPollMs);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
    reset() {
      regions = [];
      update();
    },
  };
}

/** Linux cannot forward mouse moves, so the window is shaped to the hit regions instead. */
function shapedClickThrough(window: ClickTarget): ClickThrough {
  let regions: Rect[] = [];
  let ignoring: boolean | null = null;

  const apply = (): void => {
    if (window.isDestroyed()) return;
    const shape = toShape(regions, window.getContentBounds());
    // An empty shape would restore the whole window, so ignore the mouse instead.
    const ignore = shape.length === 0;
    if (ignore !== ignoring) window.setIgnoreMouseEvents(ignore);
    ignoring = ignore;
    if (!ignore) window.setShape(shape);
  };

  return {
    setRegions(next) {
      regions = next;
      apply();
    },
    setDragging: () => {},
    start() {
      ignoring = null;
      apply();
    },
    stop: () => {},
    reset() {
      regions = [];
      apply();
    },
  };
}

export function createClickThrough(
  platform: NodeJS.Platform,
  window: ClickTarget,
  getCursor: () => Point,
): ClickThrough {
  return platform === 'linux' ? shapedClickThrough(window) : pollingClickThrough(window, getCursor);
}
