// Shared fixtures: temp folders, tiny pet packs and a recording logger.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach } from 'vitest';
import { REQUIRED_ANIMATIONS, type PetManifest } from '../../src/core/petpack';
import type { Logger } from '../../src/main/logger';

const created: string[] = [];

afterEach(() => {
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A fresh folder that is deleted after the test. */
export function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'mochi main ')); // the space is deliberate
  created.push(dir);
  return dir;
}

/** Enough of a PNG for the header reader. */
export function png(width: number, height: number): Buffer {
  const data = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(data);
  data.writeUInt32BE(13, 8);
  data.write('IHDR', 12, 'latin1');
  data.writeUInt32BE(width, 16);
  data.writeUInt32BE(height, 20);
  return data;
}

export function manifest(id: string, overrides: Partial<PetManifest> = {}): PetManifest {
  const animations = Object.fromEntries(
    REQUIRED_ANIMATIONS.map((name, row) => [name, { row, frames: 2, fps: 4, loop: true }]),
  );
  return {
    schemaVersion: 1,
    id,
    name: id.toUpperCase(),
    author: 'tests',
    version: '1.0.0',
    description: `The ${id} test pet`,
    spritesheet: 'spritesheet.png',
    frame: { width: 16, height: 16 },
    scale: 2,
    pixelArt: true,
    personality: { cheer: 0.5, energy: 0.5, chattiness: 0.5, curiosity: 0.5 },
    animations,
    ...overrides,
  };
}

/** Writes `<root>/<id>/` and returns its path. */
export function writePack(
  root: string,
  id: string,
  overrides: Record<string, unknown> = {},
): string {
  const dir = join(root, id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'pet.json'), JSON.stringify({ ...manifest(id), ...overrides }));
  writeFileSync(join(dir, 'spritesheet.png'), png(32, 16 * REQUIRED_ANIMATIONS.length));
  return dir;
}

export function recordingLogger(): Logger & { entries: string[] } {
  const entries: string[] = [];
  return {
    entries,
    info: (message, fields) => entries.push(`info ${message} ${JSON.stringify(fields ?? {})}`),
    warn: (message, fields) => entries.push(`warn ${message} ${JSON.stringify(fields ?? {})}`),
    error: (message, error) => entries.push(`error ${message} ${String(error ?? '')}`),
  };
}
