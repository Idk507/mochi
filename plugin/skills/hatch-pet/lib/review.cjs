// An enlarged copy of the sprite sheet on split light/dark ground, for checking the art.
'use strict';
const fs = require('node:fs');
const { createCanvas } = require('./canvas.cjs');
const { renderPet, SIZE } = require('./render.cjs');
const { toPng } = require('./pack.cjs');

/** Rows follow the animation order; the left half is light, the right half dark. */
function writeReview(file, def, scale = 3) {
  const { sheet } = renderPet(def);
  const out = createCanvas(sheet.width * 2 * scale, sheet.height * scale);
  const half = sheet.width * scale;
  out.rect(0, 0, half, out.height, '#dfe4ec');
  out.rect(half, 0, half, out.height, '#242b38');
  for (let y = SIZE * scale; y < out.height; y += SIZE * scale) {
    out.rect(0, y, out.width, 1, '#8890a0');
  }
  out.blit(sheet, 0, 0, scale);
  out.blit(sheet, half, 0, scale);
  fs.writeFileSync(file, toPng(out));
}

module.exports = { writeReview };
