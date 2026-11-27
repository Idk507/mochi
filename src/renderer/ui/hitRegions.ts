// Measures the interactive parts after layout changes and reports them to the main process.
import type { MochiApi, Rect } from '../../core/ipc';
import { collectRegions, sameRegions } from '../logic/regions';

export type RegionSources = {
  elements: HTMLElement[];
  petBox(): Rect | null;
  isModal(): boolean;
};

const boxOf = (element: HTMLElement): Rect | null =>
  // Elements hidden by attribute or CSS have no client rects.
  element.getClientRects().length === 0 ? null : element.getBoundingClientRect();

export function createRegionReporter(api: MochiApi, sources: RegionSources) {
  let last: Rect[] | null = null;
  let queued = false;

  function report(): void {
    queued = false;
    const view = { width: window.innerWidth, height: window.innerHeight };
    const boxes = [sources.petBox(), ...sources.elements.map(boxOf)];
    const regions = collectRegions(boxes, view, sources.isModal());
    if (last && sameRegions(last, regions)) return;
    last = regions;
    api.setHitRegions(regions);
  }

  /** Coalesces bursts of changes into one report. Timers also run while hidden. */
  function schedule(): void {
    if (queued) return;
    queued = true;
    setTimeout(report, 0);
  }

  const observer = new ResizeObserver(schedule);
  for (const element of [document.body, ...sources.elements]) observer.observe(element);
  window.addEventListener('resize', schedule);

  return { schedule };
}
