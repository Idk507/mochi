// Choreography for the big moments: celebrate and dance.
'use strict';
const { frames, pick } = require('./poses-calm.cjs');

const CONFETTI = [
  ['confettiPink', 8, 4],
  ['confettiGold', 18, 1],
  ['confettiMint', 45, 3],
  ['confettiBlue', 57, 6],
  ['confettiGold', 53, 0],
  ['confettiPink', 33, 2],
  ['confettiMint', 5, 12],
  ['confettiBlue', 26, 0],
];

/** Confetti drifts down and sways as the celebration goes on. */
const confetti = (i) =>
  i === 0
    ? []
    : CONFETTI.slice(0, i < 7 ? 8 : 4).map(([kind, x, y], n) => [
        kind,
        x + ((i + n) % 3) - 1,
        y + (i - 1) * (4 + (n % 3)),
      ]);

const celebrate = frames(8, (i) => ({
  eyes: pick(['happy', 'happy', 'shine', 'shine', 'happy', 'happy', 'happy', 'happy'], i),
  mouth: i === 0 || i === 7 ? 'smile' : 'grin',
  blush: 1,
  y: pick([0, -6, -11, -10, -4, 0, -4, 0], i),
  lean: pick([0, -2, -3, 3, 2, 0, 0, 0], i),
  squash: pick(
    [
      [1.16, 0.82],
      [0.88, 1.14],
      [0.98, 1.02],
      [0.98, 1.02],
      [0.94, 1.08],
      [1.16, 0.84],
      [0.95, 1.06],
      [1.06, 0.94],
    ],
    i,
  ),
  accent: pick([-0.5, 0.5, 1, 1, 0.5, -0.5, 1, 0.3], i),
  hands:
    i === 0 ? { l: null, r: null } : { l: [4, pick([-14, -17], i)], r: [4, pick([-17, -14], i)] },
  fx: [
    ...confetti(i),
    ...(i === 2 || i === 3
      ? [
          ['sparkle', 8, 30],
          ['sparkle', 56, 32],
        ]
      : []),
  ],
}));

const dance = frames(8, (i) => ({
  eyes: pick(['happy', 'happy', 'happy', 'happy', 'closed', 'happy', 'happy', 'happy'], i),
  mouth: pick(['grin', 'smile', 'grin', 'smile'], i),
  blush: 1,
  x: pick([-3, -4, -2, 0, 3, 4, 2, 0], i),
  y: pick([0, -4, 0, -2, 0, -4, 0, -2], i),
  lean: pick([-3, -5, -2, 0, 3, 5, 2, 0], i),
  squash: pick(
    [
      [1.08, 0.92],
      [0.94, 1.08],
    ],
    i,
  ),
  accent: pick([-1, -0.5, 0, 0.5, 1, 0.5, 0, -0.5], i),
  hands:
    i < 4
      ? { l: [4, pick([-12, -15], i)], r: [-2, 1] }
      : { l: [-2, 1], r: [4, pick([-12, -15], i)] },
  fx: pick(
    [
      [['note', 54, 24]],
      [['note', 56, 17]],
      [
        ['note', 55, 10],
        ['noteAlt', 9, 28],
      ],
      [['noteAlt', 8, 22]],
      [
        ['noteAlt', 9, 15],
        ['sparkleSmall', 54, 30],
      ],
      [
        ['noteAlt', 8, 9],
        ['note', 54, 26],
      ],
      [['note', 55, 19]],
      [
        ['note', 57, 12],
        ['sparkleSmall', 10, 30],
      ],
    ],
    i,
  ),
}));

module.exports = { party: { celebrate, dance } };
