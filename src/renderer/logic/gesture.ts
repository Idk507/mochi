// Tells a click from a double-click from a drag.
import { RENDER } from './timings';

export type GestureHandlers = {
  click(): void;
  doubleClick(): void;
  dragStart(): void;
  dragEnd(): void;
};

export type Timers = {
  set(callback: () => void, ms: number): unknown;
  clear(handle: unknown): void;
};

const browserTimers: Timers = {
  set: (callback, ms) => setTimeout(callback, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function createGesture(handlers: GestureHandlers, timers: Timers = browserTimers) {
  let origin: { x: number; y: number } | null = null;
  let dragging = false;
  let pending: unknown = null;

  const dropPending = () => {
    if (pending !== null) timers.clear(pending);
    pending = null;
  };

  /** Ends a press without producing a click. Safe to call at any time. */
  function cancel(): void {
    origin = null;
    if (!dragging) return;
    dragging = false;
    handlers.dragEnd();
  }

  return {
    down(x: number, y: number): void {
      origin = { x, y };
    },
    move(x: number, y: number): void {
      if (!origin || dragging) return;
      if (Math.hypot(x - origin.x, y - origin.y) <= RENDER.dragThresholdPx) return;
      dropPending();
      dragging = true;
      handlers.dragStart();
    },
    up(): void {
      if (!origin) return;
      if (dragging) return cancel();
      origin = null;
      if (pending !== null) {
        dropPending();
        handlers.doubleClick();
        return;
      }
      pending = timers.set(() => {
        pending = null;
        handlers.click();
      }, RENDER.doubleClickMs);
    },
    cancel,
    isDragging: (): boolean => dragging,
  };
}
