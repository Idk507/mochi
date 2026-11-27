// Shared colours and a helper that derives a shading ramp from one base colour.
'use strict';

const COMMON = {
  ink: '#3a2a3c',
  white: '#ffffff',
  blush: '#ff7f9ecc',
  heart: '#ff5c85',
  heartLight: '#ffb3c6',
  gold: '#ffd24a',
  goldLight: '#fff2b0',
  water: '#6cc4f5',
  waterLight: '#d4f1ff',
  paper: '#fffdf6',
  alert: '#ffb020',
  mint: '#5fd6a2',
  sky: '#5aa9ff',
  lilac: '#b48cff',
  shadow: '#2a1c3830',
};

/** Mixes two '#rrggbb' colours; t = 0 gives a, t = 1 gives b. */
function mix(a, b, t) {
  const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const parts = [0, 1, 2].map((i) =>
    Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${parts.join('')}`;
}

/** { fill, shade, light, outline } with cool shadows and warm highlights. */
function ramp(base) {
  return {
    fill: base,
    shade: mix(base, '#6a3d8f', 0.22),
    light: mix(base, '#fffbea', 0.55),
    outline: mix(base, '#2b1535', 0.68),
  };
}

module.exports = { COMMON, mix, ramp };
