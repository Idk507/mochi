// What Claude is doing right now, and what one turn added up to. Counts only, never content.
import type { PetEvent } from '../events';

export type Turn = Readonly<{
  startedAt: number;
  edits: number;
  reads: number;
  commands: number;
  testsPassed: number;
  testsFailed: number;
}>;

export const newTurn = (now: number): Turn => ({
  startedAt: now,
  edits: 0,
  reads: 0,
  commands: 0,
  testsPassed: 0,
  testsFailed: 0,
});

const EDITS = /^(Edit|Write|MultiEdit|NotebookEdit)$/;
const READS = /^(Read|Grep|Glob)$/;
const SHELLS = /^(Bash|PowerShell)$/;

const COMMAND_LABELS = {
  test: 'Running tests',
  build: 'Building',
  install: 'Installing packages',
  git_commit: 'Committing',
  git_push: 'Pushing',
  lint: 'Linting',
  dangerous: 'Running a risky command',
  other: 'Running a command',
} as const;

/** A short phrase for the status line, such as "Editing .ts". */
export function activityLabel({ tool, signal }: PetEvent): string | null {
  if (!tool) return null;
  if (SHELLS.test(tool)) return COMMAND_LABELS[signal?.commandClass ?? 'other'];
  const file = signal?.fileExt ? ` ${signal.fileExt}` : ' a file';
  if (EDITS.test(tool)) return `Editing${file}`;
  if (tool === 'Read') return `Reading${file}`;
  if (tool === 'Grep' || tool === 'Glob') return 'Searching the code';
  if (tool === 'WebSearch' || tool === 'WebFetch') return 'Researching';
  if (tool === 'Agent' || tool === 'Task') return 'Delegating';
  return null;
}

/** Adds a finished tool call to the turn. Failed calls count only as test results. */
export function countTool(turn: Turn, { tool, signal }: PetEvent): Turn {
  const worked = signal?.failed !== true;
  const name = tool ?? '';
  return {
    ...turn,
    edits: turn.edits + (worked && EDITS.test(name) ? 1 : 0),
    reads: turn.reads + (worked && READS.test(name) ? 1 : 0),
    commands: turn.commands + (SHELLS.test(name) ? 1 : 0),
    testsPassed: turn.testsPassed + (signal?.testResult === 'pass' ? 1 : 0),
    testsFailed: turn.testsFailed + (signal?.testResult === 'fail' ? 1 : 0),
  };
}

export function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

/** "Done in 2m: 3 edits, tests passed". Null when the turn did no tool work. */
export function summarize(turn: Turn, now: number): string | null {
  const parts: string[] = [];
  if (turn.edits) parts.push(plural(turn.edits, 'edit'));
  if (turn.reads) parts.push(plural(turn.reads, 'read'));
  if (turn.commands) parts.push(plural(turn.commands, 'command'));
  // The latest word on tests matters most: a pass after fails reads as a recovery.
  if (turn.testsPassed) parts.push(turn.testsFailed ? 'tests recovered' : 'tests passed');
  else if (turn.testsFailed) parts.push('tests still failing');
  if (!parts.length) return null;
  return `Done in ${duration(now - turn.startedAt)}: ${parts.join(', ')}`;
}
