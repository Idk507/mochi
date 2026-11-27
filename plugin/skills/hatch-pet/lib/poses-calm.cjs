// Choreography for the quieter animations. Each entry lists only what differs from the rest pose.
// squash = [sx, sy]; hands = { l, r } as [outward, down] offsets; fx = [kind, x, y].
'use strict';

const frames = (count, build) => Array.from({ length: count }, (_, i) => build(i));
const pick = (list, i) => list[i % list.length];

const idle = frames(4, (i) => ({
  squash: pick(
    [
      [1, 1],
      [1.02, 0.98],
      [1.04, 0.96],
      [1.02, 0.98],
    ],
    i,
  ),
  accent: pick([0, 0.3, 0.6, 0.3], i),
}));

const blink = frames(3, (i) => ({
  eyes: pick(['half', 'closed', 'half'], i),
}));

const think = frames(4, (i) => ({
  eyes: 'up',
  mouth: pick(['small', 'small', 'o', 'small'], i),
  brows: pick([null, 'raised', 'raised', 'raised'], i),
  lean: pick([-1, -2, -2, -1], i),
  accent: pick([0.2, 0.6, 1, 0.6], i),
  hands: {
    l: null,
    r: pick(
      [
        [-9, 5],
        [-9, 4],
      ],
      i,
    ),
  },
  fx: pick(
    [
      [['dot', 47, 25]],
      [
        ['dot', 47, 25],
        ['dotBig', 51, 19],
      ],
      [
        ['dot', 47, 25],
        ['dotBig', 51, 19],
        ['question', 56, 9],
      ],
      [
        ['dotBig', 51, 19],
        ['question', 56, 8],
      ],
    ],
    i,
  ),
}));

const work = frames(4, (i) => ({
  eyes: 'focus',
  mouth: pick(['tongue', 'small', 'tongue', 'flat'], i),
  squash: pick(
    [
      [1, 1],
      [1.03, 0.97],
      [1, 1],
      [1.03, 0.97],
    ],
    i,
  ),
  typing: pick([1, 2, 1, 2], i),
  accent: pick([0.1, -0.1], i),
  fx: pick(
    [
      [['codeLeft', 8, 32]],
      [
        ['codeLeft', 7, 27],
        ['codeSlash', 56, 34],
      ],
      [
        ['codeSlash', 57, 28],
        ['codeRight', 9, 22],
      ],
      [['codeRight', 54, 22]],
    ],
    i,
  ),
}));

const worried = frames(4, (i) => ({
  eyes: 'dot',
  brows: 'worried',
  mouth: 'wavy',
  x: pick([-1, 0, 1, 0], i),
  squash: [1.02, 0.97],
  accent: -0.4,
  hands: { l: [-8, 5], r: [-8, 5] },
  fx: [
    pick(
      [
        ['sweat', 51, 22],
        ['sweat', 52, 25],
        ['sweat', 53, 29],
        ['sweat', 53, 34],
      ],
      i,
    ),
  ],
}));

const sad = frames(4, (i) => ({
  eyes: 'sad',
  brows: 'worried',
  mouth: 'frown',
  squash: pick(
    [
      [1.06, 0.9],
      [1.07, 0.88],
      [1.08, 0.87],
      [1.07, 0.88],
    ],
    i,
  ),
  accent: -1,
  fx: pick([[['tear', 22, 50]], [['tear', 21, 54]], [['tear', 20, 58]], [['tear', 42, 50]]], i),
}));

const sleep = frames(4, (i) => ({
  eyes: 'sleep',
  mouth: pick(['small', 'o', 'o', 'small'], i),
  blush: 1,
  squash: pick(
    [
      [1.08, 0.9],
      [1.1, 0.86],
      [1.12, 0.84],
      [1.1, 0.87],
    ],
    i,
  ),
  accent: -0.7,
  fx: pick(
    [
      [['zSmall', 46, 27]],
      [
        ['zSmall', 48, 24],
        ['zMid', 53, 17],
      ],
      [
        ['zSmall', 49, 22],
        ['zMid', 54, 14],
        ['zBig', 56, 5],
      ],
      [['zMid', 55, 11]],
    ],
    i,
  ),
}));

const dragged = frames(4, (i) => ({
  eyes: 'squeeze',
  mouth: pick(['wavy', 'open', 'wavy', 'open'], i),
  y: pick([-5, -6, -5, -6], i),
  lean: pick([-4, 0, 4, 0], i),
  squash: pick(
    [
      [0.92, 1.1],
      [0.9, 1.12],
      [0.92, 1.1],
      [0.9, 1.12],
    ],
    i,
  ),
  accent: pick([1, 0, -1, 0], i),
  hands: { l: [3, -10], r: [3, -10] },
  fx: pick([[['speedLeft', 55, 38]], [], [['speedRight', 9, 38]], [['sweat', 52, 18]]], i),
}));

module.exports = { frames, pick, calm: { idle, blink, think, work, worried, sad, sleep, dragged } };
