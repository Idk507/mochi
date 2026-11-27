// All animations: playback settings plus one full pose per frame.
'use strict';
const { calm } = require('./poses-calm.cjs');
const { lively } = require('./poses-lively.cjs');
const { party } = require('./poses-party.cjs');

/** Sheet row order. [name, fps, loop] */
const TIMING = [
  ['idle', 4, true],
  ['blink', 10, false],
  ['think', 4, true],
  ['work', 8, true],
  ['wave', 6, true],
  ['happy', 10, false],
  ['celebrate', 10, false],
  ['worried', 6, true],
  ['sad', 4, true],
  ['sleep', 2, true],
  ['startled', 9, false],
  ['loved', 7, false],
  ['dragged', 6, true],
  ['dance', 8, false],
];

const REST = {
  x: 0,
  y: 0,
  lean: 0,
  squash: [1, 1],
  eyes: 'open',
  mouth: 'smile',
  brows: null,
  blush: 0,
  accent: 0,
  typing: 0,
  hands: { l: null, r: null },
  fx: [],
};

const ALL = { ...calm, ...lively, ...party };

const ANIMATION_SET = TIMING.map(([name, fps, loop], row) => ({
  name,
  row,
  fps,
  loop,
  poses: ALL[name].map((changes, frame) => ({
    ...REST,
    ...changes,
    anim: name,
    frame,
    frames: ALL[name].length,
  })),
}));

module.exports = { ANIMATION_SET };
