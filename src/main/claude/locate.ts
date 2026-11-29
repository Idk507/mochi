// Finds the user's own Claude Code. Mochi runs it unmodified and never touches its sign-in.
import { readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

export type LocateEnvironment = {
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
  home: string;
  isFile(path: string): boolean;
  list(directory: string): string[];
};

export const systemEnvironment = (): LocateEnvironment => ({
  env: process.env,
  platform: process.platform,
  home: homedir(),
  isFile: (path) => {
    try {
      return statSync(path).isFile();
    } catch {
      return false;
    }
  },
  list: (directory) => {
    try {
      return readdirSync(directory);
    } catch {
      return [];
    }
  },
});

const newestFirst = (a: string, b: string): number => b.localeCompare(a, 'en', { numeric: true });

/** The copies that ship inside the Claude desktop app, newest version first. */
function desktopCopies({ env, platform, home, list }: LocateEnvironment, name: string): string[] {
  const roots: string[] = [];
  if (platform === 'win32') {
    if (env['APPDATA']) roots.push(join(env['APPDATA'], 'Claude', 'claude-code'));
  } else if (platform === 'darwin') {
    roots.push(join(home, 'Library', 'Application Support', 'Claude', 'claude-code'));
  }
  return roots.flatMap((root) =>
    list(root)
      .sort(newestFirst)
      .flatMap((version) => [
        join(root, version, name),
        ...list(join(root, version)).map((folder) => join(root, version, folder, name)),
      ]),
  );
}

export function claudeCandidates(where: LocateEnvironment): string[] {
  const { env, platform, home } = where;
  // Only real executables: .cmd shims cannot be started safely without a shell.
  const name = platform === 'win32' ? 'claude.exe' : 'claude';
  const onPath = (env['PATH'] ?? env['Path'] ?? '')
    .split(delimiter)
    .filter(Boolean)
    .map((folder) => join(folder, name));
  const usual = [join(home, '.local', 'bin', name), join(home, '.claude', 'local', name)];
  if (platform !== 'win32') usual.push('/usr/local/bin/claude', '/opt/homebrew/bin/claude');
  const chosen = env['MOCHI_CLAUDE'] ? [env['MOCHI_CLAUDE']] : [];
  return [...chosen, ...onPath, ...usual, ...desktopCopies(where, name)];
}

export function findClaude(where: LocateEnvironment = systemEnvironment()): string | null {
  return claudeCandidates(where).find((path) => where.isFile(path)) ?? null;
}
