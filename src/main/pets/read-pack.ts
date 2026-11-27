// Loads and validates one pet pack folder.
import type { PetAssets } from '../../core/ipc';
import { linePoolsSchema, type LinePools } from '../../core/lines';
import { checkSheet, petManifestSchema } from '../../core/petpack';
import { errorCode } from '../atomic-write';
import { PACK_LIMITS } from '../constants';
import type { Logger } from '../logger';
import { readImageInfo, toDataUrl } from './image-info';
import { PackError, readPackFile } from './safe-file';

export type LoadedPet = {
  assets: PetAssets;
  lines: LinePools;
  builtIn: boolean;
  /** data: URL, or null when the pack has no usable preview. */
  preview: string | null;
};

/** Editors on Windows often add a byte order mark. */
const BOM = 0xfeff;

function parseJson(data: Buffer): unknown {
  const text = data.toString('utf8');
  return JSON.parse(text.charCodeAt(0) === BOM ? text.slice(1) : text) as unknown;
}

/** Optional files never disqualify a pack: problems are logged and the file is ignored. */
function optional<T>(logger: Logger, id: string, name: string, read: () => T): T | null {
  try {
    return read();
  } catch (error) {
    if (errorCode(error) !== 'ENOENT') {
      logger.warn(`ignoring ${name}`, { pet: id, reason: String(error) });
    }
    return null;
  }
}

function readLines(dir: string): LinePools {
  const data = readPackFile(dir, 'lines.en.json', PACK_LIMITS.linesBytes);
  const parsed = linePoolsSchema.safeParse(parseJson(data));
  if (!parsed.success) throw new PackError('invalid line pools');
  return parsed.data;
}

function readPreview(dir: string): string {
  const data = readPackFile(dir, 'preview.png', PACK_LIMITS.previewBytes);
  const info = readImageInfo(data);
  if (!info || Math.max(info.width, info.height) > PACK_LIMITS.previewPixels) {
    throw new PackError('not a small image');
  }
  return toDataUrl(info, data);
}

/** Throws with a readable reason when the pack cannot be used. */
export function readPack(dir: string, id: string, builtIn: boolean, logger: Logger): LoadedPet {
  const json = parseJson(readPackFile(dir, 'pet.json', PACK_LIMITS.manifestBytes));
  const parsed = petManifestSchema.safeParse(json);
  if (!parsed.success) {
    const where = parsed.error.issues.map((issue) => issue.path.join('.') || '(root)');
    throw new PackError(`invalid pet.json at ${where.join(', ')}`);
  }
  const manifest = parsed.data;
  if (manifest.id !== id) throw new PackError('pet.json id does not match the folder name');
  const sheet = readPackFile(dir, manifest.spritesheet, PACK_LIMITS.sheetBytes);
  const info = readImageInfo(sheet);
  if (!info) throw new PackError('spritesheet is not a PNG or WebP image');
  const problems = checkSheet(manifest, info.width, info.height);
  if (problems.length > 0) throw new PackError(problems.join('; '));
  return {
    assets: { manifest, sheet: toDataUrl(info, sheet) },
    lines: optional(logger, id, 'lines.en.json', () => readLines(dir)) ?? {},
    builtIn,
    preview: optional(logger, id, 'preview.png', () => readPreview(dir)),
  };
}
