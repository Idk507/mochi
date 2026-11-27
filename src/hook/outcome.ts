// Test and build results. Never celebrate (or worry) unless the exit status really says so.
import type { CommandClass, PetSignal } from '../core/events';
import { classifySegment, highestClass } from './classify';
import { QUOTED, splitCommand, type Segment, type Shell } from './shell';
import { unwrap } from './unwrap';

const MAX_COMMAND = 64 * 1024;
/** Timeouts, kills, interrupts and "command not found" say nothing about the code. */
const UNRELATED_EXITS = new Set([124, 126, 127, 130, 137, 143, 9009]);
const UNRELATED_TEXT = /missing script|command not found|is not recognized/i;
/** Steps that practically never decide a command's exit status. */
const TRIVIAL = new Set([
  '',
  'cd',
  'pushd',
  'popd',
  'set-location',
  'sl',
  'export',
  'set',
  'echo',
  'printf',
  'write-host',
  'write-output',
  'clear',
  'true',
  'source',
  '.',
  QUOTED, // the value left over from a PowerShell assignment
]);

export type Analysis = {
  commandClass: CommandClass;
  segments: Segment[];
  classes: CommandClass[];
  /** Too long to read to the end, so no result can be trusted. */
  truncated: boolean;
};

export function analyzeCommand(command: string, shell: Shell): Analysis {
  const segments = splitCommand(command.slice(0, MAX_COMMAND), shell);
  const classes = segments.map((segment) => classifySegment(segment, shell));
  return {
    commandClass: highestClass(classes),
    segments,
    classes,
    truncated: command.length > MAX_COMMAND,
  };
}

const negated = (segment: Segment) => segment.words.some((word) => /^\(*!$/.test(word));

/** True when a successful exit proves that segment `index` ran and succeeded. */
function provesSuccess(segments: Segment[], index: number): boolean {
  let start = index;
  while (start > 0 && segments[start]?.before === '|') start--;
  if (segments[start]?.before === '||') return false;
  const segment = segments[index];
  if (!segment || negated(segment)) return false;
  return segments.slice(index).every((s) => s.after === null || s.after === '&&');
}

export function successResults({ segments, classes, truncated }: Analysis): PetSignal {
  const proven = (wanted: CommandClass) =>
    !truncated && classes.some((c, i) => c === wanted && provesSuccess(segments, i));
  return {
    ...(proven('test') ? { testResult: 'pass' as const } : {}),
    ...(proven('build') ? { buildResult: 'pass' as const } : {}),
  };
}

export function parseExitCode(error: string): number | undefined {
  const match = /^Exit code (\d{1,10})[ \t\r]*$/m.exec(error);
  return match ? Number(match[1]) : undefined;
}

/** The class that caused a failing exit status, when only one class could have. */
function culprit({ segments, classes, truncated }: Analysis): CommandClass | null {
  if (truncated) return null;
  const errexit = segments.some((s) => s.words[0] === 'set' && /^-\w*e/.test(s.words[1] ?? ''));
  let start = 0;
  if (!errexit) {
    segments.forEach((s, i) => {
      if (s.after === ';' && i < segments.length - 1) start = i + 1;
    });
  }
  const found = new Set<CommandClass>();
  for (let i = start; i < segments.length; i++) {
    const segment = segments[i];
    const kind = classes[i];
    if (!segment || kind === undefined) return null;
    if (segment.after === '&' || segment.after === '||') return null;
    if (segment.after === '|') continue; // a pipeline reports its last command
    if (kind === 'other' && TRIVIAL.has(unwrap(segment.words)[0] ?? '')) continue;
    if (negated(segment)) return null;
    found.add(kind);
  }
  const [only] = found;
  return found.size === 1 && only !== undefined ? only : null;
}

export function failureResults(analysis: Analysis, error: string): PetSignal {
  const exitCode = parseExitCode(error);
  if (exitCode === undefined) return {};
  const unrelated = UNRELATED_EXITS.has(exitCode) || UNRELATED_TEXT.test(error);
  // pytest exits 5 when it collected no tests.
  const kind = unrelated ? null : culprit(analysis);
  const noTests =
    exitCode === 5 && analysis.segments.some((s) => s.words.join(' ').includes('pytest'));
  return {
    exitCode,
    ...(kind === 'test' && !noTests ? { testResult: 'fail' as const } : {}),
    ...(kind === 'build' ? { buildResult: 'fail' as const } : {}),
  };
}
