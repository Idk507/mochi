// Runs CLI commands in-process against a temp data folder and a fake app.
import { join } from 'node:path';
import { Readable } from 'node:stream';
import type { StatusResponse } from '../../src/core/protocol';
import type { Io } from '../../src/cli/io';
import { run } from '../../src/cli/run';
import { fakeDaemon, ROOT, writeDaemon, type Received, type Reply } from '../hook/helpers';

export const STATUS: StatusResponse = {
  version: '1.0.0',
  visible: true,
  quiet: false,
  focus: false,
  petId: 'mochi',
  pets: [{ id: 'mochi', name: 'Mochi', builtIn: true }],
  emotion: 'content',
  mood: { valence: 0, energy: 0.5 },
  bond: { value: 3.4, level: 'new', levelName: 'New friend' },
  streakDays: 2,
  stats: { testsPassed: 0, testsFailed: 0, commits: 0, sessions: 1 },
  sessions: [
    {
      sessionId: 'one',
      project: 'demo-app',
      activity: 'working',
      tool: 'Bash',
      detail: null,
      since: 0,
      lastEventAt: 0,
      todo: null,
    },
  ],
};

export type Output = { code: number; out: string; err: string };

export async function cli(
  home: string,
  argv: string[],
  extra: Partial<Io> & { input?: string } = {},
): Promise<Output> {
  const out: string[] = [];
  const err: string[] = [];
  const code = await run(argv, {
    out: (text) => out.push(text),
    err: (text) => err.push(text),
    env: { MOCHI_HOME: home, MOCHI_SIMULATE_DELAY_MS: '0' },
    cliDir: join(ROOT, 'dist'),
    stdin: Readable.from([extra.input ?? '']),
    ...extra,
  });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

export async function startApp(
  home: string,
  reply: (received: Received) => Reply = (received) =>
    received.url === '/status'
      ? { status: 200, body: STATUS }
      : received.url === '/command'
        ? { status: 200, body: { ok: true, message: 'Done.' } }
        : { status: 204 },
) {
  const daemon = await fakeDaemon(reply);
  writeDaemon(home, daemon.port);
  return daemon;
}
