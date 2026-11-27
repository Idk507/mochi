// Pet packs come from outside: every read stays inside the pack folder and under a size cap.
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { PET_ID_PATTERN } from '../../core/petpack';

export class PackError extends Error {}

const real = (path: string): string => realpathSync.native(path);

/**
 * The real path of `<root>/<id>`, or null when there is no such pack.
 * Throws when the folder is a link that leaves `root`.
 */
export function resolvePackDir(root: string, id: string): string | null {
  if (!PET_ID_PATTERN.test(id)) return null;
  let realRoot: string;
  let dir: string;
  try {
    realRoot = real(root);
    dir = real(join(root, id));
    if (!statSync(dir).isDirectory()) return null;
  } catch {
    return null;
  }
  if (dirname(dir) !== realRoot) throw new PackError('pack folder links outside the pets folder');
  return dir;
}

/** Reads a file that sits directly in `dir` (a path returned by `resolvePackDir`). */
export function readPackFile(dir: string, name: string, maxBytes: number): Buffer {
  if (name !== basename(name) || /[\\/\0]/.test(name) || name === '.' || name === '..') {
    throw new PackError(`"${name}" is not a plain file name`);
  }
  const path = real(join(dir, name));
  if (dirname(path) !== dir) throw new PackError(`"${name}" links outside the pack`);
  const stats = statSync(path);
  // Also keeps us away from Windows device names such as CON.png.
  if (!stats.isFile()) throw new PackError(`"${name}" is not a regular file`);
  if (stats.size > maxBytes) throw new PackError(`"${name}" is larger than ${maxBytes} bytes`);
  const data = readFileSync(path);
  if (data.length > maxBytes) throw new PackError(`"${name}" is larger than ${maxBytes} bytes`);
  return data;
}
