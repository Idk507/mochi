// `mochi simulate`: replays sample hook payloads into the running app.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { readJson } from '../hook/files';
import { normalize } from '../hook/normalize';
import { findAppRoot } from './appRoot';
import { sendEvent } from './client';
import { EXIT, type Io } from './io';

const DEFAULT_DELAY_MS = 400;

/** A file, a folder, or the name of a file in the project's `fixtures` folder. */
export function fixtureFiles(cliDir: string, target: string | undefined): string[] {
  const root = findAppRoot(cliDir);
  const fixtures = root ? join(root, 'fixtures') : null;
  const candidates =
    target === undefined
      ? [fixtures]
      : [
          resolve(target),
          fixtures && join(fixtures, target),
          fixtures && join(fixtures, `${target}.json`),
        ];
  const found = candidates.find((path): path is string => !!path && existsSync(path));
  if (!found) return [];
  if (!statSync(found).isDirectory()) return [found];
  return readdirSync(found)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => join(found, name));
}

export async function runSimulate(io: Io, args: string[]): Promise<number> {
  if (args.length > 1) {
    io.err('Usage: mochi simulate [fixture file or folder]');
    return EXIT.usage;
  }
  const files = fixtureFiles(io.cliDir, args[0]);
  if (files.length === 0) {
    io.err(`No fixtures found${args[0] ? ` at "${args[0]}"` : ''}.`);
    return EXIT.failed;
  }
  const delay = Number(io.env['MOCHI_SIMULATE_DELAY_MS'] ?? DEFAULT_DELAY_MS) || 0;
  let sent = 0;
  for (const file of files) {
    const event = normalize(readJson(file), { ts: Date.now() });
    if (event) {
      await sendEvent(io.env, event);
      sent++;
      if (files.length > 1) await new Promise((done) => setTimeout(done, delay));
    }
    io.out(`${basename(file)} -> ${event?.kind ?? '(ignored)'}`);
  }
  io.out(`Sent ${sent} event(s).`);
  return EXIT.ok;
}
