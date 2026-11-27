// Moves the window with the cursor between dragStart and dragEnd.
import type { Rect } from '../../core/ipc';
import { MAIN } from '../constants';
import type { Point } from './geometry';

export type DragOptions = {
  getCursor(): Point;
  getBounds(): Rect;
  setBounds(bounds: Rect): void;
  /** Called exactly once per drag, including when the safety timeout ends it. */
  onEnd(bounds: Rect, moved: boolean): void;
};

export type Drag = {
  /** False when a drag is already running. */
  start(): boolean;
  end(): void;
  isActive(): boolean;
};

export function createDrag(options: DragOptions): Drag {
  let stop: (() => void) | null = null;

  const end = (): void => stop?.();

  return {
    start() {
      if (stop) return false;
      const origin = options.getBounds();
      const grab = options.getCursor();
      let bounds = origin;
      const follow = (): void => {
        const cursor = options.getCursor();
        const x = Math.round(origin.x + cursor.x - grab.x);
        const y = Math.round(origin.y + cursor.y - grab.y);
        if (x === bounds.x && y === bounds.y) return;
        // The size is repeated so mixed-DPI moves cannot grow the window.
        bounds = { x, y, width: origin.width, height: origin.height };
        options.setBounds(bounds);
      };
      const frames = setInterval(follow, MAIN.dragFrameMs);
      const safety = setTimeout(end, MAIN.dragMaxMs);
      stop = () => {
        stop = null;
        clearInterval(frames);
        clearTimeout(safety);
        follow();
        options.onEnd(bounds, bounds.x !== origin.x || bounds.y !== origin.y);
      };
      return true;
    },
    end,
    isActive: () => stop !== null,
  };
}
