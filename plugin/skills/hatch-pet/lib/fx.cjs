// Particles. Each is centred on (x, y) and edged so that it reads on any desktop.
// 'ring' draws a dark outline all round; 'drop' only a shadow (for thin shapes).
'use strict';
const { COMMON } = require('./palette.cjs');

const DROP = '#2b3f70';
const SPRITES = {
  heart: [['.A.A.', 'ABAAA', 'AAAAA', '.AAA.', '..A..'], { A: COMMON.heart, B: COMMON.heartLight }],
  heartSmall: [['A.A', 'AAA', '.A.'], { A: COMMON.heart }],
  sparkle: [['..A..', '..A..', 'AABAA', '..A..', '..A..'], { A: COMMON.gold, B: COMMON.white }],
  sparkleSmall: [['.A.', 'ABA', '.A.'], { A: COMMON.gold, B: COMMON.white }],
  sweat: [
    ['..A..', '..A..', '.AAA.', 'ABAAA', 'AAAAA', '.AAA.'],
    { A: COMMON.water, B: COMMON.white },
  ],
  tear: [['.A.', 'ABA', 'AAA', '.A.'], { A: COMMON.water, B: COMMON.white }],
  zBig: [
    ['AAAAAAA', 'AAAAAAA', '....AA.', '...AA..', '..AA...', 'AAAAAAA', 'AAAAAAA'],
    { A: '#a9d8ff' },
    'drop',
  ],
  zMid: [['AAAAAA', '....A.', '...A..', '..A...', '.A....', 'AAAAAA'], { A: '#a9d8ff' }, 'drop'],
  zSmall: [['AAAA', '..A.', '.A..', 'AAAA'], { A: '#a9d8ff' }, 'drop'],
  question: [
    ['.AAAA.', 'AA..AA', '....AA', '..AAA.', '..AA..', '......', '..AA..'],
    { A: COMMON.lilac },
  ],
  exclaim: [['AAA', 'AAA', 'AAA', '.A.', '.A.', '...', 'AAA', 'AAA'], { A: COMMON.alert }],
  note: [['..AAA', '..A.A', '..A..', 'AAA..', 'AAA..'], { A: COMMON.lilac }],
  noteAlt: [['..AA.', '..A.A', '..A..', 'AAA..', 'AAA..'], { A: COMMON.mint }],
  dot: [['AA', 'AA'], { A: COMMON.paper }],
  dotBig: [['.AA.', 'AAAA', 'AAAA', '.AA.'], { A: COMMON.paper }],
  codeLeft: [['..A', '.A.', 'A..', '.A.', '..A'], { A: COMMON.mint }],
  codeRight: [['A..', '.A.', '..A', '.A.', 'A..'], { A: COMMON.sky }],
  codeSlash: [['..A', '..A', '.A.', 'A..', 'A..'], { A: COMMON.gold }],
  confettiPink: [['AA', '.A'], { A: COMMON.heart }],
  confettiGold: [['A.', 'AA'], { A: COMMON.gold }],
  confettiMint: [['AAA'], { A: COMMON.mint }],
  confettiBlue: [['A', 'A', 'A'], { A: COMMON.sky }],
  speedLeft: [['AAAAA', '.....', '.....', '..AAA'], { A: COMMON.paper }, 'drop'],
  speedRight: [['AAAAA', '.....', '.....', 'AAA..'], { A: COMMON.paper }, 'drop'],
};

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function drawFx(canvas, kind, x, y) {
  const sprite = SPRITES[kind];
  if (!sprite) throw new Error(`unknown particle: ${kind}`);
  const [rows, colors, edge = 'ring'] = sprite;
  const left = Math.round(x - rows[0].length / 2);
  const top = Math.round(y - rows.length / 2);
  if (edge === 'drop') {
    const shadow = Object.fromEntries(Object.keys(colors).map((key) => [key, DROP]));
    canvas.stamp(rows, left + 1, top + 1, shadow);
  } else {
    const filled = (i, j) => (rows[j]?.[i] ?? '.') !== '.';
    for (let j = -1; j <= rows.length; j += 1) {
      for (let i = -1; i <= rows[0].length; i += 1) {
        const near = NEIGHBOURS.some(([a, b]) => filled(i + a, j + b));
        if (near && !filled(i, j)) canvas.set(left + i, top + j, COMMON.ink);
      }
    }
  }
  canvas.stamp(rows, left, top, colors);
}

module.exports = { drawFx, FX_KINDS: Object.keys(SPRITES) };
