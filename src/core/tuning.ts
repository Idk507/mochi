// Brain-only tuning values that the shared config.ts contract does not define.
const MINUTE = 60 * 1000;

export const BASELINE = {
  valenceFloor: 0.1,
  valencePerCheer: 0.3,
  energyFloor: 0.3,
  energyPerTrait: 0.4,
  /** Between local midnight and `nightEndMinutes` the pet is a little drowsier. */
  nightEnergyDrop: 0.1,
  nightEndMinutes: 6 * 60,
  weekendValence: 0.05,
} as const;

export const OCCASIONS = {
  /** A "greeting day" starts here, so a session just after midnight is still last night. */
  dayStartMinutes: 5 * 60,
  morningEndMinutes: 12 * 60,
  recapFromMinutes: 17 * 60,
  welcomeBackDays: 2,
} as const;

export const MEMORY = {
  /** Cap for the seen-project and seen-tool lists. */
  seenMax: 200,
  /** Line history kept so each pool can avoid its own recent lines. */
  lineHistory: 60,
} as const;

/** A "focused" line is only offered after this much silence. */
export const FOCUSED_SILENCE_MS = 5 * MINUTE;
