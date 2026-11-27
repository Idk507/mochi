// Timings and limits used only by the main process (shared ones live in core/config.ts).
const KIB = 1024;

export const MAIN = {
  /** Must match `appId` in electron-builder.yml (Windows notifications need it). */
  appId: 'com.mochi.pet',
  /** How often the cursor is compared with the hit regions on Windows and macOS. */
  clickPollMs: 50,
  dragFrameMs: 16,
  /** A drag ends by itself after this long, in case `dragEnd` never arrives. */
  dragMaxMs: 30_000,
  anchorMargin: 16,
  /** Extra room around the pet when a large pack needs a bigger window. */
  petPadding: 40,
  /** Used until a pet pack has loaded. */
  fallbackPetSize: { width: 128, height: 128 },
  /** Linux window shapes also clip drawing, so regions get a little slack. */
  shapePadding: 8,
  maxHitRegions: 32,
  /** Mood decays continuously, so it is also saved on a slow timer. */
  autosaveMs: 60_000,
  /** Lets the reply to `stop` leave before the app quits. */
  quitDelayMs: 150,
  requestTimeoutMs: 5000,
  screenshotDelayMs: 3000,
  rendererReloadLimit: 3,
} as const;

export const PACK_LIMITS = {
  manifestBytes: 64 * KIB,
  sheetBytes: 8 * KIB * KIB,
  previewBytes: 512 * KIB,
  previewPixels: 512,
  linesBytes: 128 * KIB,
} as const;
