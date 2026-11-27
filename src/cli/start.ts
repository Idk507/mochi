// `mochi start`: launch the app unless it already answers, then wait for it.
import type { ChildProcess } from 'node:child_process';
import { spawnDetached } from '../hook/spawn';
import { planLaunch } from './appRoot';
import { DaemonError, getStatus } from './client';
import { EXIT, type Io } from './io';

export type StartOptions = {
  waitMs: number;
  spawn: (command: string, args: readonly string[]) => ChildProcess;
};

const DEFAULTS: StartOptions = { waitMs: 15_000, spawn: spawnDetached };
const POLL_MS = 250;
const PROBE_MS = 1000;

async function isRunning(env: NodeJS.ProcessEnv): Promise<boolean> {
  try {
    await getStatus(env, PROBE_MS);
    return true;
  } catch (error) {
    // Any answer, even a refusal, means something is there.
    return error instanceof DaemonError && error.reason !== 'offline';
  }
}

export async function runStart(io: Io, options: StartOptions = DEFAULTS): Promise<number> {
  if (await isRunning(io.env)) {
    io.out('Mochi is already running.');
    return EXIT.ok;
  }
  const plan = planLaunch(io.env, io.cliDir);
  if ('problems' in plan) {
    for (const problem of plan.problems) io.err(problem);
    return EXIT.failed;
  }
  let spawnError: string | null = null;
  const child = options.spawn(plan.command, plan.args);
  child.on('error', (error) => (spawnError = error.message));

  const deadline = Date.now() + options.waitMs;
  while (spawnError === null && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
    if (await isRunning(io.env)) {
      io.out('Mochi is awake.');
      return EXIT.ok;
    }
  }
  io.err(
    spawnError === null
      ? 'Started the app, but it has not answered yet. Check with "mochi status" or "mochi doctor".'
      : `Could not start the app: ${spawnError}`,
  );
  return EXIT.failed;
}
