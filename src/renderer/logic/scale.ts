// Integer-friendly sprite scaling: snap to whole device pixels per art pixel when close.
import type { Size } from './regions';

export type DisplaySize = {
  cssWidth: number;
  cssHeight: number;
  backingWidth: number;
  backingHeight: number;
};

/** How far from a whole number the ratio may be and still snap to it. */
const SNAP = 0.26;

export function displaySize(
  frame: Size,
  packScale: number,
  userScale: number,
  devicePixelRatio: number,
  pixelArt: boolean,
): DisplaySize {
  const dpr = devicePixelRatio > 0 ? devicePixelRatio : 1;
  const wanted = packScale * userScale * dpr;
  const whole = Math.round(wanted);
  const ratio = pixelArt && whole >= 1 && Math.abs(whole - wanted) <= SNAP ? whole : wanted;
  const backingWidth = Math.max(1, Math.round(frame.width * ratio));
  const backingHeight = Math.max(1, Math.round(frame.height * ratio));
  return {
    cssWidth: backingWidth / dpr,
    cssHeight: backingHeight / dpr,
    backingWidth,
    backingHeight,
  };
}
