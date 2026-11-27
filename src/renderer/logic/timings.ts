// Renderer-only timings. Shared ones live in core/config.ts.
export const RENDER = {
  /** Pointer travel before a press becomes a drag. */
  dragThresholdPx: 4,
  /** A second click within this window means "pet" instead of "click". */
  doubleClickMs: 250,
  hoverThrottleMs: 5000,
  typeMsPerChar: 22,
  /** A one-shot reaction replays while its emotion lasts. */
  encoreDelayMs: 1600,
  maxEncores: 2,
  danceChance: 0.35,
  /** Refresh of "time since" labels while the panel is open. */
  panelClockMs: 1000,
} as const;
