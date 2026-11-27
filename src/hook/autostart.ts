// Starts the app when a hook finds it down, at most once per throttle window.
import { statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { dataPaths } from '../shared/paths';
import { readLaunchInfo } from './files';
import { spawnDetached } from './spawn';

export const AUTOSTART_THROTTLE_MS = 15_000;

/** Exclusive file creation lets only one of many concurrent hooks win. */
export function claimStart(stamp: string, now: number): boolean {
  const create = () => writeFileSync(stamp, String(now), { flag: 'wx' });
  try {
    create();
    return true;
  } catch {
    try {
      if (Math.abs(now - statSync(stamp).mtimeMs) < AUTOSTART_THROTTLE_MS) return false;
      unlinkSync(stamp);
      create();
      return true;
    } catch {
      return false;
    }
  }
}

export function autoStart(paths: ReturnType<typeof dataPaths>, now: number): boolean {
  const launch = readLaunchInfo(paths.launch);
  if (!launch?.autoStart) return false;
  if (!claimStart(join(paths.root, 'autostart.stamp'), now)) return false;
  spawnDetached(launch.command, launch.args);
  return true;
}
