// Choreography for the reactions: wave, happy, startled and loved.
'use strict';
const { frames, pick } = require('./poses-calm.cjs');

const wave = frames(4, (i) => ({
  eyes: 'open',
  mouth: pick(['open', 'grin', 'open', 'grin'], i),
  brows: 'raised',
  y: pick([-2, 0, -2, 0], i),
  lean: pick([-2, 0, 1, 0], i),
  squash: pick(
    [
      [0.97, 1.04],
      [1.03, 0.97],
    ],
    i,
  ),
  accent: pick([1, 0.3], i),
  hands: {
    l: null,
    r: pick(
      [
        [1, -17],
        [5, -13],
        [1, -17],
        [-2, -14],
      ],
      i,
    ),
  },
  fx: pick([[['exclaim', 10, 18]], [['exclaim', 10, 16]], [['exclaim', 10, 18]], []], i),
}));

const happy = frames(6, (i) => ({
  eyes: 'happy',
  mouth: pick(['smile', 'grin', 'grin', 'grin', 'grin', 'smile'], i),
  blush: 1,
  y: pick([0, -5, -9, -5, 0, 0], i),
  squash: pick(
    [
      [1.14, 0.84],
      [0.9, 1.12],
      [0.97, 1.03],
      [0.94, 1.08],
      [1.16, 0.84],
      [1.02, 0.98],
    ],
    i,
  ),
  accent: pick([-0.5, 0, 1, 1, -0.5, 0.2], i),
  hands: pick(
    [
      { l: null, r: null },
      { l: [2, -9], r: [2, -9] },
      { l: [4, -13], r: [4, -13] },
      { l: [3, -10], r: [3, -10] },
      { l: null, r: null },
      { l: null, r: null },
    ],
    i,
  ),
  fx: pick(
    [
      [],
      [['sparkleSmall', 10, 30]],
      [
        ['sparkle', 9, 20],
        ['sparkleSmall', 55, 14],
      ],
      [
        ['sparkleSmall', 8, 15],
        ['sparkle', 56, 22],
      ],
      [['sparkleSmall', 55, 30]],
      [],
    ],
    i,
  ),
}));

const startled = frames(3, (i) => ({
  eyes: 'wide',
  mouth: pick(['o', 'open', 'o'], i),
  brows: 'raised',
  y: pick([-6, -4, 0], i),
  squash: pick(
    [
      [0.86, 1.15],
      [0.92, 1.08],
      [1.12, 0.88],
    ],
    i,
  ),
  accent: pick([1, 1, 0.4], i),
  hands: pick(
    [
      { l: [4, -11], r: [4, -11] },
      { l: [3, -8], r: [3, -8] },
      { l: null, r: null },
    ],
    i,
  ),
  fx: pick(
    [
      [
        ['exclaim', 54, 10],
        ['speedLeft', 56, 40],
        ['speedRight', 8, 40],
      ],
      [
        ['exclaim', 54, 12],
        ['speedLeft', 57, 46],
        ['speedRight', 7, 46],
      ],
      [['exclaim', 54, 14]],
    ],
    i,
  ),
}));

const loved = frames(6, (i) => ({
  eyes: pick(['happy', 'heart', 'heart', 'heart', 'heart', 'happy'], i),
  mouth: pick(['smile', 'cat', 'cat', 'cat', 'cat', 'smile'], i),
  blush: 2,
  lean: pick([0, -2, -1, 1, 2, 0], i),
  squash: pick(
    [
      [1.08, 0.92],
      [0.98, 1.02],
      [1.03, 0.97],
      [0.98, 1.02],
      [1.03, 0.97],
      [1, 1],
    ],
    i,
  ),
  accent: pick([0, 0.5, 1, 0.5, 1, 0.3], i),
  hands: { l: [-5, 5], r: [-5, 5] },
  fx: pick(
    [
      [['heartSmall', 48, 28]],
      [
        ['heart', 51, 22],
        ['heartSmall', 13, 28],
      ],
      [
        ['heart', 53, 15],
        ['heart', 11, 22],
      ],
      [
        ['heartSmall', 55, 8],
        ['heart', 10, 15],
        ['heartSmall', 46, 26],
      ],
      [
        ['heartSmall', 9, 8],
        ['heart', 50, 18],
      ],
      [['heartSmall', 52, 11]],
    ],
    i,
  ),
}));

module.exports = { lively: { wave, happy, startled, loved } };
