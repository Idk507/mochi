// Destructive commands. Every pattern is anchored on the program word, never on free text.
import type { Shell } from './shell';

const REMOVERS = new Set(['remove-item', 'rm', 'ri', 'del', 'erase', 'rd', 'rmdir']);

function unixForceRemove(args: readonly string[]): boolean {
  // Only genuine rm flag clusters: `-rf`, `-fr`, `-Rfv`, `-r -f`.
  const short = args.filter((arg) => /^-[rRfivdI]+$/.test(arg)).join('');
  const recursive = /[rR]/.test(short) || args.includes('--recursive');
  const force = short.includes('f') || args.includes('--force');
  return recursive && force;
}

/** PowerShell accepts abbreviated parameters: -Recurse, -r; -Force, -fo. */
function powerShellForceRemove(args: readonly string[]): boolean {
  const names = args
    .filter((arg) => arg.startsWith('-') && !arg.toLowerCase().endsWith(':$false'))
    .map((arg) => arg.slice(1).split(':')[0]?.toLowerCase() ?? '');
  const has = (full: string, min: number) =>
    names.some((name) => name.length >= min && full.startsWith(name));
  return has('recurse', 1) && has('force', 2);
}

/** Returns git's subcommand and its arguments, skipping global options. */
export function gitSubcommand(args: readonly string[]): [string, string[]] {
  let i = 0;
  while (args[i]?.startsWith('-')) {
    i += /^(-C|-c|--git-dir|--work-tree|--namespace)$/.test(args[i] ?? '') ? 2 : 1;
  }
  return [args[i] ?? '', args.slice(i + 1)];
}

export function isDangerous(program: string, args: readonly string[], shell: Shell): boolean {
  if (program === 'rm' && unixForceRemove(args)) return true;
  const removes = REMOVERS.has(program);
  if (removes && (program === 'remove-item' || shell === 'powershell')) {
    if (powerShellForceRemove(args)) return true;
  }
  if (['del', 'erase', 'rd', 'rmdir'].includes(program)) {
    if (args.some((arg) => /^\/{1,2}s$/i.test(arg))) return true;
  }
  if (program === 'format') return args.some((arg) => /^[a-z]:[\\/ ]*$/i.test(arg));
  if (program !== 'git') return false;
  const [sub, rest] = gitSubcommand(args);
  if (rest.includes('--dry-run')) return false;
  if (sub === 'reset') return rest.includes('--hard');
  return sub === 'push' && rest.some((arg) => arg === '--force' || /^-[a-z]*f[a-z]*$/.test(arg));
}
