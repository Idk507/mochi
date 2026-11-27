// The pet on screen: its pack, personality and speech lines.
import type { PetAssets } from '../core/ipc';
import { mergeLines, type LinePools } from '../core/lines';
import { DEFAULT_PERSONALITY, type Personality } from '../core/petpack';
import type { PetPacks } from './pets/pack-loader';

export type ActivePet = {
  /** The pet actually shown, which differs from the setting after a fallback. */
  id: string;
  assets: PetAssets | null;
  personality: Personality;
  lines: LinePools;
};

export function activatePet(packs: PetPacks, id: string, baseLines: LinePools): ActivePet {
  const pet = packs.loadWithFallback(id);
  if (!pet) return { id, assets: null, personality: DEFAULT_PERSONALITY, lines: baseLines };
  return {
    id: pet.assets.manifest.id,
    assets: pet.assets,
    personality: pet.assets.manifest.personality,
    lines: mergeLines(baseLines, pet.lines),
  };
}
