// The part of the brain that survives restarts, plus the state.json envelope.
import * as z from 'zod/mini';
import { settingsSchema } from './settings';

const num = () => z.number();
const day = () => z.string(); // local "YYYY-MM-DD", empty when never

export const persistedBrainSchema = z.object({
  mood: z.object({ valence: num(), energy: num() }),
  bond: num(),
  bondDay: z.object({ day: day(), gained: num(), clicks: num(), pets: num() }),
  streak: z.object({ days: num(), lastDay: day() }),
  milestones: z.array(z.string()),
  stats: z.object({
    testsPassed: num(),
    testsFailed: num(),
    commits: num(),
    sessions: num(),
  }),
  /** Counters for today's recap. */
  today: z.object({
    day: day(),
    commits: num(),
    testsPassed: num(),
    testsFixed: num(),
    recapShown: z.boolean(),
  }),
  lateNightDay: day(),
  greetingDay: day(),
  seenProjects: z.array(z.string()),
  seenTools: z.array(z.string()),
  lastTestFailed: z.boolean(),
  /** Consecutive test/build failures, for the "green after 3 fails" milestone. */
  failRun: num(),
  recentLines: z.array(z.string()),
});

export type PersistedBrain = z.infer<typeof persistedBrainSchema>;

export const STATE_SCHEMA_VERSION = 1;

export const stateFileSchema = z.object({
  schemaVersion: z.literal(STATE_SCHEMA_VERSION),
  settings: settingsSchema,
  brain: z.nullable(persistedBrainSchema),
});

export type StateFile = z.infer<typeof stateFileSchema>;
