// "Plug in your Claude": what is installed, whether it is signed in, and adding the plugin.
import { execFile } from 'node:child_process';
import type { ClaudeStatus } from '../../core/chat';

export const PLUGIN_ID = 'mochi@mochi-pet';

export type Execute = (file: string, args: string[]) => Promise<{ ok: boolean; output: string }>;

export const execute: Execute = (file, args) =>
  new Promise((resolve) => {
    const env = { ...process.env };
    delete env['ELECTRON_RUN_AS_NODE'];
    execFile(file, args, { env, timeout: 60_000, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ ok: !error, output: `${stdout}${error ? stderr : ''}` });
    });
  });

/** Reads only the yes/no from `auth status`; account details are discarded here. */
export function readSignedIn(output: string): boolean | null {
  try {
    const value = (JSON.parse(output) as { loggedIn?: unknown }).loggedIn;
    return typeof value === 'boolean' ? value : null;
  } catch {
    return null;
  }
}

export async function checkClaude(path: string | null, run: Execute = execute) {
  const status: ClaudeStatus = {
    checked: true,
    found: path !== null,
    path,
    version: null,
    signedIn: null,
    pluginInstalled: null,
  };
  if (!path) return status;
  const [version, auth, plugins] = await Promise.all([
    run(path, ['--version']),
    run(path, ['auth', 'status']),
    run(path, ['plugin', 'list']),
  ]);
  status.version = version.ok ? (version.output.trim().split(/\s+/)[0] ?? null) : null;
  // A signed-out status exits with an error but still prints the JSON.
  status.signedIn = readSignedIn(auth.output);
  status.pluginInstalled = plugins.ok ? plugins.output.includes(PLUGIN_ID) : null;
  return status;
}

/** Adds the local marketplace, then the plugin. Returns a short message for the user. */
export async function installPlugin(
  claude: string,
  appRoot: string,
  run: Execute = execute,
): Promise<{ ok: boolean; message: string }> {
  // Adding a marketplace that already exists may fail; installing decides the outcome.
  await run(claude, ['plugin', 'marketplace', 'add', appRoot]);
  const result = await run(claude, ['plugin', 'install', PLUGIN_ID]);
  if (result.ok) {
    return { ok: true, message: 'Plugin installed. New Claude Code sessions will show here.' };
  }
  return { ok: false, message: result.output.trim().slice(-300) || 'The install did not work.' };
}

/** Opens this same conversation in a terminal, in the folder it belongs to. */
export function resumeCommand(
  claude: string,
  sessionId: string,
  folder: string,
  platform: NodeJS.Platform,
): string {
  const quote = (value: string): string =>
    platform === 'win32'
      ? `'${value.replaceAll("'", "''")}'`
      : `'${value.replaceAll("'", `'\\''`)}'`;
  const call = platform === 'win32' ? '& ' : '';
  return `cd ${quote(folder)}; ${call}${quote(claude)} --resume ${quote(sessionId)}`;
}

/** The command for the user to run: signing in is always done by them, in Anthropic's flow. */
export function signInCommand(claude: string, platform: NodeJS.Platform): string {
  return platform === 'win32'
    ? `& "${claude}" auth login`
    : `'${claude.replaceAll("'", `'\\''`)}' auth login`;
}
