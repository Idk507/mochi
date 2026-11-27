// Pixel faces. 'K' is the ink colour, 'W' the eye shine, 'P' the inside of the mouth.
'use strict';
const { COMMON } = require('./palette.cjs');

const EYES = {
  open: ['.KK.', 'KWKK', 'KKKK', 'KKKK', '.KK.'],
  dot: ['.KK.', 'KWKK', 'KKKK', '.KK.'],
  up: ['.KK.', 'KKWK', 'KKKK', '.KK.', '....', '....'],
  half: ['....', 'KKKK', 'KWKK', '.KK.'],
  focus: ['KKKKK', '.KWK.', '.KKK.'],
  closed: ['....', 'KKKK'],
  happy: ['.KKK.', 'KK.KK', 'K...K'],
  sleep: ['.....', 'K...K', '.KKK.'],
  wide: ['.KKKK.', 'KWWKKK', 'KWWKKK', 'KKKKKK', 'KKKKWK', '.KKKK.'],
  sad: ['.KKK.', 'KWWKK', 'KKKKK', 'KKKWK', '.KKK.'],
  heart: ['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'],
  shine: ['..K..', '.KYK.', 'KYWYK', '.KYK.', '..K..'],
  squeeze: ['KK..', '..KK', '..KK', 'KK..'],
};

const MOUTHS = {
  smile: ['K....K', '.KKKK.'],
  grin: ['KKKKKKKK', 'KPPPPPPK', '.KPPPPK.', '..KKKK..'],
  open: ['.KKKK.', 'KPPPPK', 'KPPPPK', '.KKKK.'],
  o: ['.KK.', 'KPPK', '.KK.'],
  frown: ['.KKKK.', 'K....K'],
  wavy: ['.KK..KK.', 'K..KK..K'],
  flat: ['KKKK'],
  small: ['KK'],
  tongue: ['KKKKKK', '..PP..'],
  cat: ['K..KK..K', '.KK..KK.'],
  none: [],
};

const BROWS = {
  worried: ['..KK', 'KK..'],
  firm: ['KK..', '..KK'],
  raised: ['KKKK'],
};

const mirror = (rows) => rows.map((row) => [...row].reverse().join(''));
const widthOf = (rows) => rows[0]?.length ?? 0;

/**
 * look: { x, y, gap, mouthDy, ink?, shine?, mouthFill?, blush?, blushDx? }
 * (x, y) is the point between the eyes, in canvas pixels.
 */
function drawFace(canvas, look, pose) {
  const { x, y, gap = 5, mouthDy = 4 } = look;
  const colors = {
    K: look.ink ?? COMMON.ink,
    W: look.shine ?? COMMON.white,
    P: look.mouthFill ?? '#e2607f',
    R: COMMON.heart,
    Y: COMMON.gold,
  };
  const cx = Math.round(x);
  const cy = Math.round(y);
  const eye = EYES[pose.eyes] ?? EYES.open;
  const w = widthOf(eye);
  const top = cy - Math.floor(eye.length / 2);
  // Wide eyes grow outwards from the same centre as the normal ones.
  const inset = Math.max(1, gap - Math.floor((w - 4) / 2));
  const right = pose.eyes === 'squeeze' ? mirror(eye) : eye;
  if (pose.blush > 0) {
    const reach = gap + (look.blushDx ?? 3);
    const rows = pose.blush > 1 ? ['.BBB.', 'BBBBB', '.BBB.'] : ['.BB.', 'BBBB'];
    const blush = { B: look.blush ?? COMMON.blush };
    canvas.stamp(rows, cx - reach - widthOf(rows), cy + 3, blush);
    canvas.stamp(rows, cx + reach, cy + 3, blush);
  }
  canvas.stamp(eye, cx - inset - w, top, colors);
  canvas.stamp(right, cx + inset, top, colors);
  const brow = BROWS[pose.brows];
  if (brow) {
    canvas.stamp(brow, cx - gap - 4, top - 3, colors);
    canvas.stamp(mirror(brow), cx + gap, top - 3, colors);
  }
  const mouth = MOUTHS[pose.mouth] ?? [];
  if (mouth.length) canvas.stamp(mouth, cx - widthOf(mouth) / 2, cy + mouthDy, colors);
}

module.exports = { drawFace, EYES, MOUTHS };
