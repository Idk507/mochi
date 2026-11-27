// Command classification for Bash and PowerShell. Only the class ever leaves the hook.
import type { CommandClass } from '../core/events';
import { isDangerous } from './dangerous';
import type { Segment, Shell } from './shell';
import { classifyTool } from './tools';
import { unwrap } from './unwrap';

/** Highest priority first. */
const PRIORITY: readonly CommandClass[] = [
  'dangerous',
  'git_commit',
  'git_push',
  'test',
  'build',
  'lint',
  'install',
  'other',
];

const MANAGERS = new Set(['npm', 'pnpm', 'yarn', 'bun']);
const INSTALL = new Set(['install', 'i', 'ci', 'add', 'update', 'upgrade']);
const VALUE_FLAGS = /^(--prefix|--filter|--workspace|--cwd|--dir|-C|-F)$/;

function classifyScript(script: string): CommandClass | null {
  if (/^(t|tests?|e2e)($|[:._-])/.test(script)) return 'test';
  if (/^(build|compile|typecheck|type-check|tsc)($|[:._-])/.test(script)) return 'build';
  return /^lint($|[:._-])/.test(script) ? 'lint' : null;
}

function classifyManager(manager: string, args: string[]): CommandClass {
  const inert = args.some((arg) => /^(--version|--help|-h|--dry-run)$/.test(arg));
  let i = 0;
  while (args[i]?.startsWith('-')) {
    const flag = args[i] ?? '';
    i += VALUE_FLAGS.test(flag) || (manager === 'npm' && flag === '-w') ? 2 : 1;
  }
  if (manager === 'yarn' && args[i] === 'workspace') i += 2;
  let sub = args[i];
  if (sub === undefined) return manager === 'yarn' && !inert ? 'install' : 'other';
  if (sub === 'run' || sub === 'run-script') {
    do i++;
    while (args[i]?.startsWith('-'));
    sub = args[i] ?? '';
  } else if (INSTALL.has(sub)) {
    return 'install';
  }
  const script = classifyScript(sub);
  if (script) return inert ? 'other' : script;
  // yarn, pnpm and bun also run local binaries by name: `pnpm vitest`.
  return manager === 'npm' ? 'other' : classifyTool(sub, args.slice(i + 1));
}

export function classifySegment(segment: Segment, shell: Shell): CommandClass {
  const [program, ...args] = unwrap(segment.words);
  if (program === undefined) return 'other';
  if (isDangerous(program, args, shell)) return 'dangerous';
  return MANAGERS.has(program) ? classifyManager(program, args) : classifyTool(program, args);
}

export function highestClass(classes: readonly CommandClass[]): CommandClass {
  return PRIORITY.find((candidate) => classes.includes(candidate)) ?? 'other';
}
