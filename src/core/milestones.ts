// Milestones are stored once and celebrated once.
import type { PersistedBrain } from './persisted';

type Rule = { id: string; reached: (saved: PersistedBrain, greenAfterFails: boolean) => boolean };

const RULES: readonly Rule[] = [
  { id: 'first_session', reached: (s) => s.stats.sessions >= 1 },
  { id: 'first_commit', reached: (s) => s.stats.commits >= 1 },
  { id: 'tests_10', reached: (s) => s.stats.testsPassed >= 10 },
  { id: 'tests_100', reached: (s) => s.stats.testsPassed >= 100 },
  { id: 'tests_1000', reached: (s) => s.stats.testsPassed >= 1000 },
  { id: 'streak_7', reached: (s) => s.streak.days >= 7 },
  { id: 'streak_30', reached: (s) => s.streak.days >= 30 },
  { id: 'green_after_fails', reached: (_, greenAfterFails) => greenAfterFails },
];

export function earnMilestones(
  saved: PersistedBrain,
  greenAfterFails: boolean,
): { saved: PersistedBrain; earned: string[] } {
  const earned = RULES.filter(
    (rule) => !saved.milestones.includes(rule.id) && rule.reached(saved, greenAfterFails),
  ).map((rule) => rule.id);
  if (earned.length === 0) return { saved, earned };
  return { saved: { ...saved, milestones: [...saved.milestones, ...earned] }, earned };
}
