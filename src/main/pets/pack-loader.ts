// Finds pet packs: user packs override built-ins with the same id.
import { readdirSync } from 'node:fs';
import { PET_ID_PATTERN } from '../../core/petpack';
import type { PetSummary } from '../../core/protocol';
import { DEFAULT_SETTINGS } from '../../core/settings';
import type { Logger } from '../logger';
import { readPack, type LoadedPet } from './read-pack';
import { resolvePackDir } from './safe-file';

export type { LoadedPet } from './read-pack';

export const DEFAULT_PET_ID = DEFAULT_SETTINGS.petId;

export type PetPacks = {
  /** Exactly this pet, or null when it is missing or invalid. */
  load(id: string): LoadedPet | null;
  /** This pet, else the default pet, else null. */
  loadWithFallback(id: string): LoadedPet | null;
  list(): PetSummary[];
};

export type PackOptions = { builtInDir: string; userDir: string; logger: Logger };

function folderNames(root: string): string[] {
  try {
    return readdirSync(root).filter((name) => PET_ID_PATTERN.test(name));
  } catch {
    return [];
  }
}

export function createPetPacks({ builtInDir, userDir, logger }: PackOptions): PetPacks {
  const reported = new Set<string>();
  const sources = [
    { root: userDir, builtIn: false },
    { root: builtInDir, builtIn: true },
  ];

  const load = (id: string): LoadedPet | null => {
    for (const { root, builtIn } of sources) {
      try {
        const dir = resolvePackDir(root, id);
        if (dir) return readPack(dir, id, builtIn, logger);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        // The list is rebuilt often; say each problem once.
        const key = `${root}\n${id}\n${reason}`;
        if (!reported.has(key)) logger.warn('invalid pet pack', { pet: id, builtIn, reason });
        reported.add(key);
      }
    }
    return null;
  };

  return {
    load,
    loadWithFallback(id) {
      const pet = load(id) ?? (id === DEFAULT_PET_ID ? null : load(DEFAULT_PET_ID));
      if (!pet) logger.error(`no usable pet pack for "${id}" and no default pet`);
      return pet;
    },
    list() {
      const ids = [...new Set(sources.flatMap(({ root }) => folderNames(root)))].sort(
        (a, b) => Number(b === DEFAULT_PET_ID) - Number(a === DEFAULT_PET_ID) || a.localeCompare(b),
      );
      return ids.flatMap((id) => {
        const pet = load(id);
        if (!pet) return [];
        const { name, description } = pet.assets.manifest;
        return [{ id, name, description, builtIn: pet.builtIn, preview: pet.preview }];
      });
    },
  };
}
