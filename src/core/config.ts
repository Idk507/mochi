// All timings, limits and thresholds live here.
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

export const APP_VERSION = '1.0.0';

export const NET = {
  host: '127.0.0.1',
  defaultPort: 47821,
  portFallbacks: 10,
  maxBodyBytes: 8 * 1024,
} as const;

export const HOOK = {
  // Hard deadlines from process start (D11). Claude Code waits only for `SessionEnd`, so that
  // one must be quick. Background hooks get longer, or a busy machine loses events.
  waitedFor: { deadlineMs: 150, postTimeoutMs: 60 },
  background: { deadlineMs: 2 * SECOND, postTimeoutMs: 1500 },
  maxStdinBytes: 8 * 1024 * 1024,
} as const;

export const ACTIVITY = {
  errorShowMs: 8 * SECOND,
  doneToIdleMs: 2 * MINUTE,
  thinkingStaleMs: 10 * MINUTE,
  workingStaleMs: 15 * MINUTE,
  waitingStaleMs: 60 * MINUTE,
  sessionDropMs: 2 * HOUR,
  endedRemoveMs: 30 * SECOND,
  /** After this long, the wave softens to a calm waiting pose. */
  waitingCalmMs: 30 * SECOND,
  /** A tool running this long earns one check-in. */
  longTaskMs: 90 * SECOND,
} as const;

export const MOOD = {
  valenceHalfLifeMs: 4 * MINUTE,
  energyHalfLifeMs: 2 * MINUTE,
  sleepAfterIdleMs: 15 * MINUTE,
  sleepyEnergy: 0.15,
  sleepEnergyBaseline: 0.1,
  worriedValence: -0.4,
  sadWindowMs: 10 * MINUTE,
  sadFailCount: 3,
} as const;

export const PULSE_MS = {
  startled: 1 * SECOND,
  happy: 3 * SECOND,
  loved: 3 * SECOND,
  relieved: 4 * SECOND,
  excited: 4 * SECOND,
  proud: 5 * SECOND,
  worried: 6 * SECOND,
  sad: 6 * SECOND,
} as const;

export const BOND = {
  max: 100,
  dailyCap: 5,
  clickGain: 0.1,
  clicksPerDay: 1,
  petGain: 0.2,
  petsPerDay: 2,
  levels: [
    { id: 'new', min: 0, name: 'New friend' },
    { id: 'buddy', min: 20, name: 'Buddy' },
    { id: 'partner', min: 50, name: 'Partner' },
    { id: 'best', min: 80, name: 'Best friend' },
  ],
} as const;

export const SPEECH = {
  cooldownMs: 20 * SECOND,
  cooldownQuietPetMs: 40 * SECOND,
  cooldownChattyPetMs: 12 * SECOND,
  recentLines: 10,
  bubbleMinMs: 4 * SECOND,
  bubbleMaxMs: 6 * SECOND,
  /** "Needs you" bubbles stay this long. */
  alertMs: 30 * SECOND,
} as const;

export const WELLBEING = {
  lateNightStartMinutes: 30,
  lateNightEndMinutes: 5 * 60,
  longSessionMs: 2 * HOUR,
} as const;

export const UI = {
  tickMs: 1000,
  blinkMinMs: 3 * SECOND,
  blinkMaxMs: 7 * SECOND,
  windowWidth: 360,
  windowHeight: 480,
  /** Gap between the pet and its window corner; matches renderer/styles/overlay.css. */
  petInsetX: 8,
  petInsetY: 4,
  saveDebounceMs: 2 * SECOND,
} as const;

export const FOCUS_TIMER = { defaultMinutes: 25, maxMinutes: 180 } as const;

export const LOG = { maxBytes: 1024 * 1024, files: 3 } as const;
