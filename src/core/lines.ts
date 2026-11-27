// Speech line pools: key (emotion or occasion) → bond level → lines.
import * as z from 'zod/mini';

export const BOND_LEVEL_IDS = ['new', 'buddy', 'partner', 'best'] as const;
export type BondLevelId = (typeof BOND_LEVEL_IDS)[number];

/** Pool keys besides the emotion names. */
export const OCCASION_KEYS = [
  'done',
  'milestone',
  'recap',
  'morning',
  'lateNight',
  'welcomeBack',
  'weekend',
] as const;

const lineList = z.array(z.string().check(z.minLength(1), z.maxLength(80)));

export const linePoolsSchema = z.record(
  z.string(),
  z.object({
    new: z.optional(lineList),
    buddy: z.optional(lineList),
    partner: z.optional(lineList),
    best: z.optional(lineList),
  }),
);

export type LinePools = z.infer<typeof linePoolsSchema>;

/** A pet pack's lines replace the default list for the same key and level. */
export function mergeLines(base: LinePools, override: LinePools): LinePools {
  const merged: LinePools = { ...base };
  for (const [key, levels] of Object.entries(override)) {
    merged[key] = { ...merged[key], ...levels };
  }
  return merged;
}
