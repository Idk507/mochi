// Opens a Claude Code session in the Claude desktop app with the official
// `claude --desktop --resume <id>` command, which needs a real terminal to run in.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export type OpenRequest = {
  claude: string;
  /** Null opens the folder itself rather than a conversation. */
  sessionId: string | null;
  /** Null means "find it from the session id". */
  folder: string | null;
};
export type OpenResult = { ok: boolean; message: string; copy?: string };

export type Folders = {
  list(directory: string): string[];
  isDirectory(path: string): boolean;
  exists(path: string): boolean;
};

export const systemFolders: Folders = {
  list: (directory) => {
    try {
      return readdirSync(directory);
    } catch {
      return [];
    }
  },
  isDirectory: (path) => {
    try {
      return statSync(path).isDirectory();
    } catch {
      return false;
    }
  },
  exists: (path) => existsSync(path),
};

/** How Claude Code names a project's folder under `projects`. */
export const encodeProject = (path: string): string => path.replace(/[^a-zA-Z0-9]/g, '-');

/**
 * Finds the real folder behind an encoded name by walking the disk, using folder names only.
 * No transcript is ever read.
 */
export function decodeProject(name: string, folders: Folders): string | null {
  const drive = name.match(/^([A-Za-z])--/);
  const root = drive ? `${drive[1]}:\\` : '/';
  const walk = (path: string, encoded: string): string | null => {
    if (encoded === name) return path;
    for (const child of folders.list(path)) {
      const next = join(path, child);
      const joined = encoded.endsWith('-') ? encoded : `${encoded}-`;
      const candidate = `${joined}${encodeProject(child)}`;
      if (name !== candidate && !name.startsWith(`${candidate}-`)) continue;
      if (!folders.isDirectory(next)) continue;
      const found = walk(next, candidate);
      if (found) return found;
    }
    return null;
  };
  return walk(root, encodeProject(root));
}

const SESSION_ID = /^[A-Za-z0-9-]{8,128}$/;

export function findSessionFolder(
  sessionId: string,
  projects: string,
  folders: Folders = systemFolders,
): string | null {
  if (!SESSION_ID.test(sessionId)) return null;
  const project = folders
    .list(projects)
    .find((name) => folders.exists(join(projects, name, `${sessionId}.jsonl`)));
  return project ? decodeProject(project, folders) : null;
}

/** Claude Code offers the desktop hand-off on macOS and 64-bit Intel/AMD Windows. */
export function canUseDesktop(platform: NodeJS.Platform, arch: string): boolean {
  return platform === 'darwin' || (platform === 'win32' && arch === 'x64');
}

const powershellQuote = (value: string): string => `'${value.replaceAll("'", "''")}'`;
const shellQuote = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;

/** The program and arguments that run `claude <args>` in a new terminal, in `folder`. */
export function terminalLaunch(
  claude: string,
  folder: string,
  args: string[],
  platform: NodeJS.Platform,
): { file: string; args: string[] } {
  if (platform === 'win32') {
    const script = [
      `Set-Location -LiteralPath ${powershellQuote(folder)}`,
      `& ${powershellQuote(claude)} ${args.map(powershellQuote).join(' ')}`,
      // Keep the window only when something went wrong, so the reason can be read.
      `if ($LASTEXITCODE) { Read-Host 'Press Enter to close' }`,
    ].join('\n');
    const encoded = Buffer.from(script, 'utf16le').toString('base64');
    return {
      file: 'cmd.exe',
      args: [
        '/c',
        'start',
        'Claude Code',
        'powershell.exe',
        '-NoProfile',
        '-EncodedCommand',
        encoded,
      ],
    };
  }
  const command = `cd ${shellQuote(folder)} && ${[claude, ...args].map(shellQuote).join(' ')}`;
  const apple = command.replaceAll('\\', '\\\\').replaceAll('"', '\\"');
  return {
    file: 'osascript',
    args: ['-e', `tell application "Terminal" to do script "${apple}"`],
  };
}

export type OpenerOptions = {
  platform: NodeJS.Platform;
  arch: string;
  env: NodeJS.ProcessEnv;
  home?: string;
  folders?: Folders;
  launch?(file: string, args: string[], env: NodeJS.ProcessEnv): void;
};

const launchDetached = (file: string, args: string[], env: NodeJS.ProcessEnv): void => {
  const child = spawn(file, args, { env, detached: true, stdio: 'ignore', windowsHide: true });
  child.on('error', () => {});
  child.unref();
};

export function createSessionOpener(options: OpenerOptions) {
  const { platform, arch, env } = options;
  const folders = options.folders ?? systemFolders;
  const launch = options.launch ?? launchDetached;
  const config = env['CLAUDE_CONFIG_DIR'] || join(options.home ?? homedir(), '.claude');

  return ({ claude, sessionId, folder }: OpenRequest): OpenResult => {
    if (sessionId !== null && !SESSION_ID.test(sessionId)) {
      return { ok: false, message: 'That session cannot be opened.' };
    }
    const where =
      folder ?? (sessionId && findSessionFolder(sessionId, join(config, 'projects'), folders));
    if (!where) return { ok: false, message: 'I could not find that session’s folder.' };
    const resume = sessionId ? ['--resume', sessionId] : [];
    if (!canUseDesktop(platform, arch)) {
      const run = [claude, ...resume].map(shellQuote).join(' ');
      return {
        ok: false,
        message: 'Opening the desktop app is not available here. I copied the terminal command.',
        copy: `cd ${shellQuote(where)} && ${run}`,
      };
    }
    const clean = { ...env };
    delete clean['ELECTRON_RUN_AS_NODE'];
    const target = terminalLaunch(claude, where, ['--desktop', ...resume], platform);
    launch(target.file, target.args, clean);
    return { ok: true, message: 'Opening it in the Claude desktop app...' };
  };
}
