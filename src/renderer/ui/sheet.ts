// Loads a sprite sheet and measures where its visible pixels are.
import type { PetAssets, Rect } from '../../core/ipc';
import type { PetManifest } from '../../core/petpack';
import { findHead, type Head } from '../logic/accessories';
import { opaqueBounds } from '../logic/regions';

export type LoadedSheet = {
  image: HTMLImageElement;
  /** Clickable body: the idle pose. */
  bodyBounds: Rect | null;
  /** Everything any frame ever draws (Linux clips the window to the hit regions). */
  drawnBounds: Rect | null;
  /** The head in the frame whose sheet origin is given, for accessories. */
  head(cell: { x: number; y: number }): Head | null;
};

function cellsOf(pack: PetManifest, names: string[]): { x: number; y: number }[] {
  return names.flatMap((name) => {
    const animation = pack.animations[name];
    if (!animation) return [];
    return Array.from({ length: animation.frames }, (_, i) => ({
      x: i * pack.frame.width,
      y: animation.row * pack.frame.height,
    }));
  });
}

function measure(pack: PetManifest, image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return { bodyBounds: null, drawnBounds: null, head: () => null };
  context.drawImage(image, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const bounds = (names: string[]) =>
    opaqueBounds(data, canvas.width, pack.frame, cellsOf(pack, names));
  const heads = new Map<string, Head | null>();
  return {
    bodyBounds: bounds(['idle']),
    drawnBounds: bounds(Object.keys(pack.animations)),
    head(cell: { x: number; y: number }): Head | null {
      const key = `${cell.x},${cell.y}`;
      let found = heads.get(key);
      if (found === undefined) {
        found = findHead(data, canvas.width, pack.frame, cell);
        heads.set(key, found);
      }
      return found;
    },
  };
}

export function loadSheet(assets: PetAssets): Promise<LoadedSheet> {
  return new Promise((resolve, reject) => {
    // Only data: URLs are allowed; packs never point anywhere else.
    if (!assets.sheet.startsWith('data:image/')) {
      reject(new Error('sprite sheet is not an image data URL'));
      return;
    }
    const image = new Image();
    image.onload = () => resolve({ image, ...measure(assets.manifest, image) });
    image.onerror = () => reject(new Error('sprite sheet could not be decoded'));
    image.src = assets.sheet;
  });
}
