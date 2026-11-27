// Doctor: validates one pet pack (data only: pet.json and the sheet's PNG header).
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { checkSheet, PET_ID_PATTERN, petManifestSchema } from '../core/petpack';
import { readJson } from '../hook/files';
import { dataPaths } from '../shared/paths';
import { findAppRoot } from './appRoot';
import { fail, ok, warn, type Check } from './check';

/** Width and height from the IHDR chunk, or null when the file is not a PNG. */
export function pngSize(file: string): { width: number; height: number } | null {
  const header = Buffer.alloc(24);
  try {
    const handle = openSync(file, 'r');
    try {
      if (readSync(handle, header, 0, header.length, 0) < header.length) return null;
    } finally {
      closeSync(handle);
    }
  } catch {
    return null;
  }
  const signature = header.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  if (!signature || header.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: header.readUInt32BE(16), height: header.readUInt32BE(20) };
}

/** User packs override built-in ones with the same id. */
function findPack(env: NodeJS.ProcessEnv, cliDir: string, id: string): string | null {
  const root = findAppRoot(cliDir);
  const folders = [dataPaths(env).pets, ...(root ? [join(root, 'pets')] : [])];
  return (
    folders.map((folder) => join(folder, id)).find((pack) => existsSync(join(pack, 'pet.json'))) ??
    null
  );
}

export function checkPet(env: NodeJS.ProcessEnv, cliDir: string, id: string): Check[] {
  if (!PET_ID_PATTERN.test(id)) return [fail(`"${id}" is not a valid pet id`)];
  const folder = findPack(env, cliDir, id);
  if (!folder) return [fail(`No pet.json found for "${id}" (looked in ${dataPaths(env).pets})`)];
  const parsed = petManifestSchema.safeParse(readJson(join(folder, 'pet.json')));
  if (!parsed.success) {
    return parsed.error.issues.map((issue) =>
      fail(`pet.json ${issue.path.join('.') || '(file)'}: ${issue.message}`),
    );
  }
  const pack = parsed.data;
  if (pack.id !== id) return [fail(`pet.json id "${pack.id}" does not match folder "${id}"`)];
  const sheet = join(folder, pack.spritesheet);
  if (!existsSync(sheet)) return [fail(`Missing spritesheet ${sheet}`)];
  if (pack.spritesheet.endsWith('.webp')) {
    return [warn(`Pet "${id}": pet.json is valid; WebP sheet dimensions were not checked`)];
  }
  const size = pngSize(sheet);
  if (!size) return [fail(`${sheet} is not a valid PNG`)];
  const problems = checkSheet(pack, size.width, size.height);
  return problems.length > 0
    ? problems.map((problem) => fail(`Pet "${id}": ${problem}`))
    : [ok(`Pet "${id}" is valid (${size.width}x${size.height}, ${folder})`)];
}
