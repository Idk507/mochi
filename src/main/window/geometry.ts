// Window size and placement, in screen DIPs. Pure.
import { UI } from '../../core/config';
import type { Rect } from '../../core/ipc';
import type { Anchor, Corner, Settings } from '../../core/settings';
import { MAIN } from '../constants';

export type Point = { x: number; y: number };
export type Size = { width: number; height: number };
export type Displays = { primary: Rect; all: Rect[] };

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/**
 * The window grows with scales above 1 (and for large pets), and never outgrows the screen.
 * Smaller scales keep the base size so the bubble and panel still fit.
 */
export function windowSize(scale: number, pet: Size | null, area: Size): Size {
  const factor = Math.max(1, scale);
  const fit = (base: number, petSide: number, limit: number): number =>
    Math.round(Math.min(Math.max(base * factor, pet ? petSide + MAIN.petPadding : 0), limit));
  return {
    width: fit(UI.windowWidth, pet?.width ?? 0, area.width),
    height: fit(UI.windowHeight, pet?.height ?? 0, area.height),
  };
}

export function anchorPosition(
  anchor: Exclude<Anchor, 'free'>,
  size: Size,
  area: Rect,
  margin: number = MAIN.anchorMargin,
): Point {
  const x = anchor.endsWith('left') ? area.x + margin : area.x + area.width - size.width - margin;
  const y = anchor.startsWith('top')
    ? area.y + margin
    : area.y + area.height - size.height - margin;
  return clampToArea({ x, y }, size, area);
}

function clampToArea(position: Point, size: Size, area: Rect): Point {
  return {
    x: Math.round(clamp(position.x, area.x, Math.max(area.x, area.x + area.width - size.width))),
    y: Math.round(clamp(position.y, area.y, Math.max(area.y, area.y + area.height - size.height))),
  };
}

function overlap(a: Rect, b: Rect): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return Math.max(0, width) * Math.max(0, height);
}

function distance(a: Rect, b: Rect): number {
  return Math.hypot(
    a.x + a.width / 2 - (b.x + b.width / 2),
    a.y + a.height / 2 - (b.y + b.height / 2),
  );
}

/** The display a window mostly sits on, or the nearest one when it is off every screen. */
export function pickArea(bounds: Rect, { primary, all }: Displays): Rect {
  let best = primary;
  for (const area of all) {
    const gain = overlap(bounds, area) - overlap(bounds, best);
    if (gain > 0 || (gain === 0 && distance(bounds, area) < distance(bounds, best))) best = area;
  }
  return best;
}

export function clampPosition(position: Point, size: Size, displays: Displays): Point {
  return clampToArea(position, size, pickArea({ ...position, ...size }, displays));
}

/** Where a resized window goes so that the pet's corner stays put. */
export function resizeAround(old: Rect, size: Size, corner: Corner): Point {
  return {
    x: Math.round(corner.endsWith('left') ? old.x : old.x + old.width - size.width),
    y: Math.round(corner.startsWith('top') ? old.y : old.y + old.height - size.height),
  };
}

/**
 * After a drag: keeps the pet where it was dropped (pulled back on screen if needed) and picks
 * the window corner that lets the rest of the window stay on screen. This is how the pet can
 * reach the top and left edges although its window is much larger than it is.
 */
export function reseat(
  bounds: Rect,
  pet: Size,
  corner: Corner,
  displays: Displays,
): { position: Point; corner: Corner } {
  const insetX = UI.petInsetX;
  const insetY = UI.petInsetY;
  const dropped = {
    x: corner.endsWith('left') ? bounds.x + insetX : bounds.x + bounds.width - insetX - pet.width,
    y: corner.startsWith('top')
      ? bounds.y + insetY
      : bounds.y + bounds.height - insetY - pet.height,
  };
  const area = pickArea({ ...dropped, ...pet }, displays);
  const spot = clampToArea(dropped, pet, area);
  const right = spot.x + pet.width + insetX - bounds.width;
  const bottom = spot.y + pet.height + insetY - bounds.height;
  const left = spot.x - insetX;
  const top = spot.y - insetY;
  // How far each layout would stick out. Bottom right is preferred when it fits; when neither
  // side fits (short screens, large scales) the smaller overhang moves the pet the least.
  const prefer = (first: number, second: number): boolean => first <= 0 || first <= second;
  const horizontal = prefer(area.x - right, left + bounds.width - (area.x + area.width))
    ? 'right'
    : 'left';
  const vertical = prefer(area.y - bottom, top + bounds.height - (area.y + area.height))
    ? 'bottom'
    : 'top';
  const position = {
    x: horizontal === 'right' ? right : left,
    y: vertical === 'bottom' ? bottom : top,
  };
  return {
    position: clampToArea(position, bounds, area),
    corner: `${vertical}-${horizontal}`,
  };
}

export function resolveBounds(
  settings: Pick<Settings, 'anchor' | 'scale' | 'windowPosition'>,
  pet: Size | null,
  displays: Displays,
): Rect {
  const { anchor, scale, windowPosition } = settings;
  const saved = anchor === 'free' ? windowPosition : null;
  const area = saved
    ? pickArea({ ...saved, width: UI.windowWidth, height: UI.windowHeight }, displays)
    : displays.primary;
  const size = windowSize(scale, pet, area);
  const position = saved
    ? clampPosition(saved, size, displays)
    : anchorPosition(anchor === 'free' ? 'bottom-right' : anchor, size, area);
  return { ...position, ...size };
}
