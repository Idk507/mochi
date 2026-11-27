// `mochi doctor`: finds out why the pet might not be reacting.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readLaunchInfo } from '../hook/files';
import { dataPaths } from '../shared/paths';
import { fail, ok, warn, type Check } from './check';
import { checkPet } from './checkPet';
import { checkPlugin } from './checkPlugin';
import { getStatus } from './client';
import { EXIT, type Io } from './io';

export function checkNode(version: string): Check {
  const [major = 0, minor = 0] = version.split('.').map(Number);
  if (major > 22 || (major === 22 && minor >= 12)) return ok(`Node.js ${version}`);
  return major >= 18
    ? warn(`Node.js ${version}: hook and CLI work, but building the app needs 22.12 or newer`)
    : fail(`Node.js ${version} is too old; install 22.12 or newer`);
}

function checkDataDir(env: NodeJS.ProcessEnv): Check {
  const { root } = dataPaths(env);
  try {
    mkdirSync(root, { recursive: true });
    const probe = join(root, `.doctor-${process.pid}`);
    writeFileSync(probe, 'ok');
    rmSync(probe);
    return ok(`Data folder is writable: ${root}`);
  } catch {
    return fail(`Cannot write to the data folder: ${root}`);
  }
}

async function checkDaemon(env: NodeJS.ProcessEnv): Promise<Check> {
  try {
    const status = await getStatus(env, 2500);
    return ok(`App ${status.version} is reachable on port ${status.port}`);
  } catch (error) {
    return warn(error instanceof Error ? error.message : 'App is not reachable');
  }
}

function checkAutoStart(env: NodeJS.ProcessEnv): Check {
  const launch = readLaunchInfo(dataPaths(env).launch);
  if (!launch) return warn('Auto-start is unavailable until the app has run once');
  return ok(`Auto-start is ${launch.autoStart ? 'on' : 'off'}`);
}

export async function runDoctor(io: Io, args: string[]): Promise<number> {
  const [flag, petId, ...extra] = args;
  if (flag !== undefined && (flag !== '--pet' || petId === undefined || extra.length > 0)) {
    io.err('Usage: mochi doctor [--pet <id>]');
    return EXIT.usage;
  }
  const checks = [
    checkNode(process.versions.node),
    checkDataDir(io.env),
    await checkDaemon(io.env),
    checkAutoStart(io.env),
    ...checkPlugin(io.cliDir),
    ...(petId === undefined ? [] : checkPet(io.env, io.cliDir, petId)),
  ];
  const marks = { ok: '[ok]  ', warn: '[warn]', fail: '[FAIL]' };
  for (const check of checks) io.out(`${marks[check.level]} ${check.text}`);
  const failed = checks.filter((check) => check.level === 'fail').length;
  io.out(failed === 0 ? 'No problems found.' : `${failed} problem(s) found.`);
  return failed === 0 ? EXIT.ok : EXIT.failed;
}
