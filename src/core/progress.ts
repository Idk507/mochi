// Long-term memory updates: streak, stats, today's counters and things seen before.
import { daysBetween, localTime, type LocalTime } from './clock';
import type { Outcome } from './emotion/outcome';
import type { PetEvent } from './events';
import type { PersistedBrain } from './persisted';
import { MEMORY, OCCASIONS } from './tuning';

export type Facts = {
  /** First activity after at least two days away. */
  welcomeBack: boolean;
  /** First startup or resume of the greeting day. */
  firstStartOfDay: boolean;
  /** A test run passed after the previous one failed. */
  relieved: boolean;
  /** Green after three or more consecutive test or build failures. */
  greenAfterFails: boolean;
  newTool: boolean;
  newProject: boolean;
};

export const isFreshStart = (event: PetEvent): boolean =>
  event.kind === 'session_start' &&
  event.signal?.source !== 'clear' &&
  event.signal?.source !== 'fork';

export function rollToday(saved: PersistedBrain, day: string): PersistedBrain {
  if (day <= saved.today.day) return saved;
  const today = { day, commits: 0, testsPassed: 0, testsFixed: 0, recapShown: false };
  return { ...saved, today };
}

function recordDay(saved: PersistedBrain, day: string) {
  const { lastDay, days } = saved.streak;
  const gap = lastDay ? daysBetween(lastDay, day) : null;
  if (gap !== null && gap <= 0) return { saved, welcomeBack: false };
  const streak = { days: gap === 1 ? days + 1 : 1, lastDay: day };
  return {
    saved: { ...saved, streak },
    welcomeBack: gap !== null && gap >= OCCASIONS.welcomeBackDays,
  };
}

function recordOutcome(saved: PersistedBrain, outcome: Outcome) {
  const stats = { ...saved.stats };
  const today = { ...saved.today };
  let { lastTestFailed, failRun } = saved;
  const relieved = outcome.test === 'pass' && lastTestFailed;
  if (outcome.test === 'pass') {
    stats.testsPassed += 1;
    today.testsPassed += 1;
    if (relieved) today.testsFixed += 1;
    lastTestFailed = false;
  } else if (outcome.test === 'fail') {
    stats.testsFailed += 1;
    lastTestFailed = true;
  }
  if (outcome.commit) {
    stats.commits += 1;
    today.commits += 1;
  }
  const failed = outcome.test === 'fail' || outcome.build === 'fail';
  const green = !failed && (outcome.test === 'pass' || outcome.build === 'pass');
  const greenAfterFails = green && failRun >= 3;
  if (failed) failRun += 1;
  if (green) failRun = 0;
  return {
    saved: { ...saved, stats, today, lastTestFailed, failRun },
    relieved,
    greenAfterFails,
  };
}

function remember(list: string[], item: string): string[] {
  return list.includes(item) ? list : [...list, item].slice(-MEMORY.seenMax);
}

export function recordEvent(
  before: PersistedBrain,
  event: PetEvent,
  outcome: Outcome,
  now: number,
  local: LocalTime,
  utcOffsetMinutes: number,
): { saved: PersistedBrain; facts: Facts } {
  const counted = recordOutcome(before, outcome);
  let saved = counted.saved;

  let welcomeBack = false;
  if (event.kind === 'prompt' || isFreshStart(event)) {
    ({ saved, welcomeBack } = recordDay(saved, local.day));
  }

  let firstStartOfDay = false;
  if (isFreshStart(event)) {
    const shifted = now - OCCASIONS.dayStartMinutes * 60 * 1000;
    const greetingDay = localTime(shifted, utcOffsetMinutes).day;
    firstStartOfDay = greetingDay > saved.greetingDay;
    if (firstStartOfDay) saved = { ...saved, greetingDay };
    if (event.signal?.source !== 'resume') {
      saved = { ...saved, stats: { ...saved.stats, sessions: saved.stats.sessions + 1 } };
    }
  }

  const newProject = event.kind === 'prompt' && !saved.seenProjects.includes(event.project);
  if (newProject) saved = { ...saved, seenProjects: remember(saved.seenProjects, event.project) };
  const tool = event.kind === 'tool_start' ? event.tool : undefined;
  const newTool = tool !== undefined && !saved.seenTools.includes(tool);
  if (newTool) saved = { ...saved, seenTools: remember(saved.seenTools, tool) };

  const { relieved, greenAfterFails } = counted;
  return {
    saved,
    facts: { welcomeBack, firstStartOfDay, relieved, greenAfterFails, newTool, newProject },
  };
}
