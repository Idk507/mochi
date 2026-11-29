// Runs one chat turn with Claude Code in print mode and reports what happens.
import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { parseStreamLine, type ChatEvent, type ChatMode, type ChatModel } from '../../core/chat';

export type Turn = {
  claude: string;
  prompt: string;
  folder: string;
  model: ChatModel;
  mode: ChatMode;
  resume: string | null;
  /** Absolute path of the bundled approval hook. */
  approveHook: string;
};

export type RunningTurn = { cancel(): void };
export type Runner = (turn: Turn, onEvent: (event: ChatEvent) => void) => RunningTurn;

/** Session-only settings: every permission prompt is answered by the user in Mochi. */
export function approvalSettings(approveHook: string): string {
  return JSON.stringify({
    hooks: {
      PermissionRequest: [
        { hooks: [{ type: 'command', command: 'node', args: [approveHook], timeout: 130 }] },
      ],
    },
  });
}

export function turnArguments(turn: Turn): string[] {
  return [
    '-p',
    '--output-format',
    'stream-json',
    '--verbose',
    // Replies appear as they are written.
    '--include-partial-messages',
    // Never inherit a looser default from the user's settings.
    '--permission-mode',
    turn.mode,
    '--settings',
    approvalSettings(turn.approveHook),
    ...(turn.model ? ['--model', turn.model] : []),
    ...(turn.resume ? ['--resume', turn.resume] : []),
  ];
}

function killTree(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return;
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
    } else {
      process.kill(-child.pid, 'SIGTERM');
    }
  } catch {
    child.kill();
  }
}

export const runTurn: Runner = (turn, onEvent) => {
  const env = { ...process.env };
  delete env['ELECTRON_RUN_AS_NODE'];
  const child = spawn(turn.claude, turnArguments(turn), {
    cwd: turn.folder,
    env,
    windowsHide: true,
    detached: process.platform !== 'win32',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buffer = '';
  let errors = '';
  let finished = false;
  const emit = (event: ChatEvent): void => {
    if (finished) return;
    if (event.type === 'done') finished = true;
    onEvent(event);
  };
  const read = (line: string): void => parseStreamLine(line).forEach(emit);
  child.stdout?.setEncoding('utf8').on('data', (chunk: string) => {
    const lines = (buffer + chunk).split('\n');
    buffer = lines.pop() ?? '';
    lines.forEach(read);
  });
  child.stderr?.setEncoding('utf8').on('data', (chunk: string) => {
    errors = (errors + chunk).slice(-1500);
  });
  const fail = (error: string): void => emit({ type: 'done', ok: false, costUsd: null, error });
  child.on('error', (error) => fail(`Could not start Claude Code: ${error.message}`));
  child.on('close', (code) => {
    read(buffer);
    fail(errors.trim() || `Claude Code ended without an answer (exit ${String(code)}).`);
  });
  // The prompt goes through stdin, never the command line.
  child.stdin?.on('error', () => {});
  child.stdin?.end(turn.prompt);
  return {
    cancel: () => {
      finished = true;
      killTree(child);
    },
  };
};
