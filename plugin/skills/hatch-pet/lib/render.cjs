// Composes frames in order: shadow, body, laptop, hands, particles.
'use strict';
const { createCanvas } = require('./canvas.cjs');
const { paint, box, ellipse } = require('./shapes.cjs');
const { createStage, CENTER, GROUND } = require('./stage.cjs');
const { drawFx } = require('./fx.cjs');
const { COMMON } = require('./palette.cjs');
const { ANIMATION_SET } = require('./poses.cjs');

const SIZE = 64;

function drawShadow(canvas, pose, width) {
  const lift = Math.max(0, -pose.y);
  const rx = Math.max(7, width - lift * 0.9) * (pose.squash[0] > 1.05 ? 1.08 : 1);
  paint(canvas, ellipse(CENTER + pose.x, GROUND + 2, rx, 3), { fill: COMMON.shadow });
}

function drawLaptop(canvas) {
  const metal = { fill: '#8e9ab8', shade: '#66708f', light: '#c9d2e8', outline: '#33324d' };
  paint(canvas, box(22, 52, 20, 7, 2), metal);
  paint(canvas, box(19, 59, 26, 2, 1), { ...metal, fill: '#b7c0d9' });
  canvas.stamp(['A.A', 'AAA', '.A.'], 31, 54, { A: '#9ff5d0' });
}

/**
 * def: { draw(stage), hand?(stage, side, x, y, active), adjust?(pose),
 *        handAt?: [outward, y], reach?, faceY?, shadow?: radius }
 */
function renderFrame(def, basePose) {
  const pose = def.adjust ? def.adjust({ ...basePose }) : basePose;
  const canvas = createCanvas(SIZE, SIZE);
  const stage = createStage(canvas, pose);
  drawShadow(canvas, pose, def.shadow ?? 19);
  def.draw(stage);
  if (pose.typing) drawLaptop(canvas);
  if (def.hand) {
    const [outward, handY] = def.handAt ?? [17, 48];
    for (const side of [-1, 1]) {
      const offset = side < 0 ? pose.hands.l : pose.hands.r;
      const [dx, dy] = offset ?? [0, 0];
      // Raised hands reach past wide heads.
      const reach = dy < -8 ? Math.max(outward + dx, def.reach ?? 0) : outward + dx;
      let [x, y] = stage.at(CENTER + side * reach, handY + dy);
      x = Math.min(58, Math.max(6, x));
      if (pose.typing) {
        x = CENTER + side * 13;
        y = (pose.typing === 1) === side < 0 ? 54 : 57;
      }
      def.hand(stage, side, x, y, Boolean(offset) || pose.typing > 0);
    }
  }
  // Tears start at the eyes, wherever this pet's face is.
  const tearShift = (def.faceY ?? 45) - 45 + pose.y;
  for (const [kind, x, y] of pose.fx) {
    drawFx(canvas, kind, x, kind === 'tear' ? y + tearShift : y);
  }
  return canvas;
}

/** Returns { sheet, preview, animations } for a pet definition. */
function renderPet(def) {
  const columns = Math.max(...ANIMATION_SET.map((a) => a.poses.length));
  const sheet = createCanvas(columns * SIZE, ANIMATION_SET.length * SIZE);
  const animations = {};
  for (const { name, row, fps, loop, poses } of ANIMATION_SET) {
    poses.forEach((pose, i) => sheet.blit(renderFrame(def, pose), i * SIZE, row * SIZE));
    animations[name] = { row, frames: poses.length, fps, loop, ...(loop ? {} : { next: 'idle' }) };
  }
  const preview = createCanvas(SIZE * 2, SIZE * 2);
  preview.blit(renderFrame(def, ANIMATION_SET[0].poses[0]), 0, 0, 2);
  return { sheet, preview, animations };
}

module.exports = { renderFrame, renderPet, SIZE };
