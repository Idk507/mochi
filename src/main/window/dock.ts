// Where the chat sits so that it stays beside the pet. Pure.
import { UI } from '../../core/config';
import type { Rect } from '../../core/ipc';
import type { Corner } from '../../core/settings';
import type { Size } from './geometry';

export const CHAT_SIZE: Size = { width: 400, height: 600 };
/** Space between the chat card and the pet. */
const GAP = 6;
/** The chat window keeps this transparent margin around its card, for the shadow and tail. */
export const CHAT_MARGIN = 14;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** The pet's box on screen, from its window, corner and drawn size. */
export function petBox(window: Rect, corner: Corner, pet: Size): Rect {
  const x = corner.endsWith('left')
    ? window.x + UI.petInsetX
    : window.x + window.width - UI.petInsetX - pet.width;
  const y = corner.startsWith('top')
    ? window.y + UI.petInsetY
    : window.y + window.height - UI.petInsetY - pet.height;
  return { x, y, width: pet.width, height: pet.height };
}

/**
 * Beside the pet on whichever side has room, preferring the side toward the middle of the
 * screen, with the bottoms level (tops level when the pet hangs from the top).
 */
export function dockChat(
  pet: Rect,
  corner: Corner,
  area: Rect,
  size: Size = CHAT_SIZE,
): { bounds: Rect; side: 'left' | 'right' } {
  const width = Math.min(size.width, area.width);
  const height = Math.min(size.height, area.height);
  const leftX = pet.x - GAP - width + CHAT_MARGIN;
  const rightX = pet.x + pet.width + GAP - CHAT_MARGIN;
  const fitsLeft = leftX >= area.x;
  const fitsRight = rightX + width <= area.x + area.width;
  const wantsLeft = corner.endsWith('right');
  const side = (wantsLeft ? fitsLeft || !fitsRight : !fitsRight && fitsLeft) ? 'left' : 'right';
  const wantedY = corner.startsWith('top')
    ? pet.y - CHAT_MARGIN
    : pet.y + pet.height - height + CHAT_MARGIN;
  return {
    side,
    bounds: {
      x: Math.round(clamp(side === 'left' ? leftX : rightX, area.x, area.x + area.width - width)),
      y: Math.round(clamp(wantedY, area.y, area.y + area.height - height)),
      width,
      height,
    },
  };
}
