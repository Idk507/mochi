// daemon.json tells the hook and CLI where the daemon listens and how to authenticate.
import { readFileSync, rmSync } from 'node:fs';
import { daemonInfoSchema, type DaemonInfo } from '../core/protocol';
import { writeJsonAtomic } from './atomic-write';

export function writeDaemonFile(file: string, info: DaemonInfo): void {
  writeJsonAtomic(file, daemonInfoSchema.parse(info), 0o600);
}

/** Removes the file only if it still describes this daemon. */
export function removeDaemonFile(file: string, token: string): void {
  try {
    const parsed = daemonInfoSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')));
    if (parsed.success && parsed.data.token !== token) return;
  } catch {
    // Missing or unreadable: removal below is a no-op or cleans up junk.
  }
  rmSync(file, { force: true });
}
