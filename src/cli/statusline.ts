// `mochi statusline`: one short line for Claude Code's status bar. It never fails.
import type { Readable } from 'node:stream';
import * as z from 'zod/mini';
import { ACTIVITY_STATES } from '../core/types';
import { getStatus, type Status } from './client';
import { EXIT, type Io } from './io';
import { printable } from './text';

export const STATUSLINE_TIMEOUT_MS = 300;
const STDIN_TIMEOUT_MS = 200;
const MAX_STDIN = 1024 * 1024;

const inputSchema = z.object({ session_id: z.string() });

const ACTIVITY: Record<string, [string, string]> = {
  waiting: ['🙋', 'needs you'],
  error: ['😿', 'hit an error'],
  working: ['🔨', 'working'],
  thinking: ['🤔', 'thinking'],
  done: ['✅', 'done'],
};

/** Reads what arrives within the time limit, then lets go of the stream. */
function readSome(stream: Readable & { isTTY?: boolean }): Promise<string> {
  if (stream.isTTY) return Promise.resolve('');
  return new Promise((resolve) => {
    let text = '';
    const finish = () => {
      clearTimeout(timer);
      stream.destroy();
      resolve(text);
    };
    const timer = setTimeout(finish, STDIN_TIMEOUT_MS);
    stream.on('data', (chunk: Buffer | string) => {
      if (text.length < MAX_STDIN) text += chunk.toString();
    });
    stream.on('end', finish);
    stream.on('error', finish);
  });
}

function sessionId(raw: string): string | undefined {
  try {
    const parsed = inputSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.session_id : undefined;
  } catch {
    return undefined;
  }
}

/** This session's state if the app knows it, otherwise the most urgent one. */
export function statusLine(status: Status, id: string | undefined): string {
  const order: readonly string[] = ACTIVITY_STATES;
  const session =
    status.sessions.find((entry) => entry.sessionId === id) ??
    [...status.sessions].sort((a, b) => order.indexOf(a.activity) - order.indexOf(b.activity))[0];
  const name = status.pets.find((entry) => entry.id === status.petId)?.name ?? 'Mochi';
  const [emoji, state] = ACTIVITY[session?.activity ?? ''] ?? [
    status.emotion === 'sleepy' ? '😴' : '🍡',
    status.emotion,
  ];
  const tool = session?.activity === 'working' && session.tool ? ` (${session.tool})` : '';
  return printable(`${emoji} ${name}: ${state}${tool}`);
}

export async function runStatusline(io: Io): Promise<number> {
  try {
    const raw = await readSome(io.stdin);
    const status = await getStatus(io.env, STATUSLINE_TIMEOUT_MS);
    io.out(statusLine(status, sessionId(raw)));
  } catch {
    io.out('💤 Mochi: off');
  }
  return EXIT.ok;
}
