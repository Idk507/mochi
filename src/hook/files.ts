// Reads the small JSON files the app writes. Missing or malformed files read as null.
import { readFileSync } from 'node:fs';
import {
  daemonInfoSchema,
  launchInfoSchema,
  type DaemonInfo,
  type LaunchInfo,
} from '../core/protocol';

export function readJson(file: string): unknown {
  try {
    // Windows editors may add a byte-order mark.
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

export function readDaemonInfo(file: string): DaemonInfo | null {
  const parsed = daemonInfoSchema.safeParse(readJson(file));
  return parsed.success ? parsed.data : null;
}

export function readLaunchInfo(file: string): LaunchInfo | null {
  const parsed = launchInfoSchema.safeParse(readJson(file));
  return parsed.success ? parsed.data : null;
}
