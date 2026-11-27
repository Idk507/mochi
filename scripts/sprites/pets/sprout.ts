import {
  box,
  capsule,
  ellipse,
  paint,
  polygon,
  type PetDef,
  type Stage,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

const CLAY = { fill: '#e99a6c', shade: '#c26a4c', light: '#ffc9a1', outline: '#6d3126' };
const SOIL = { fill: '#7a5140', shade: '#5c382f', outline: '#4a2a22' };
const LEAF = { fill: '#86d067', shade: '#4d9e52', light: '#d0f29c', outline: '#285537' };

/** A pointed leaf from the stem top (x, y) to the tip (tx, ty). */
function leaf(stage: Stage, x: number, y: number, tx: number, ty: number): void {
  const dx = tx - x;
  const dy = ty - y;
  const length = Math.hypot(dx, dy) || 1;
  const nx = (-dy / length) * 5;
  const ny = (dx / length) * 5;
  stage.paint(
    polygon([
      [x, y],
      [x + dx * 0.3 + nx, y + dy * 0.3 + ny],
      [x + dx * 0.7 + nx * 0.85, y + dy * 0.7 + ny * 0.85],
      [tx, ty],
      [x + dx * 0.65 - nx * 0.8, y + dy * 0.65 - ny * 0.8],
      [x + dx * 0.25 - nx * 0.75, y + dy * 0.25 - ny * 0.75],
    ]),
    LEAF,
  );
  const [ax, ay] = stage.at(x, y);
  const [bx, by] = stage.at(x + dx * 0.7, y + dy * 0.7);
  stage.canvas.line(ax, ay, bx, by, '#3d8347');
}

/** The flower only opens for celebrations and dances. */
function flower(stage: Stage, x: number, y: number): void {
  const petal = { fill: '#ff9ec4', light: '#ffd6e6', outline: '#8f3563' };
  for (const [px, py] of [
    [0, -3.5],
    [3.5, -1],
    [2, 3],
    [-2, 3],
    [-3.5, -1],
  ] as const) {
    stage.paint(ellipse(x + px, y + py, 2.8, 2.8), petal);
  }
  stage.paint(ellipse(x, y, 2.4, 2.4), { fill: '#ffd24a', outline: '#a5642a' });
}

export const sprout: PetDef = {
  meta: {
    id: 'sprout',
    name: 'Sprout',
    author: 'Mochi contributors',
    description: 'A curious potted seedling who blooms when there is something to celebrate.',
    personality: { cheer: 0.6, energy: 0.4, chattiness: 0.25, curiosity: 0.95 },
  },
  shadow: 15,
  handAt: [18, 47],
  faceY: 48,
  draw(stage) {
    const { accent, anim, frame } = stage.pose;
    const sway = anim === 'think' ? 3 : anim === 'dance' ? accent * 3 : accent;
    const topX = 32 + sway;
    const topY = accent < -0.5 ? 31 : 27;
    stage.paint(capsule(32, 39, topX, topY, 1.6), LEAF);
    const lift = accent * 4;
    // Two seed leaves in a wide V; thinking tilts one of them like a cocked head.
    leaf(stage, topX - 1, topY + 1, topX - 15, topY - 4 - lift);
    leaf(stage, topX + 1, topY, topX + 15, topY - 8 - lift + (anim === 'think' ? 9 : 0));
    if (anim === 'celebrate' && frame > 0) flower(stage, topX, topY - 7);
    else if (anim === 'dance' || anim === 'loved') flower(stage, topX, topY - 6);
    else stage.paint(ellipse(topX + sway / 2, topY - 2, 2.2, 3), LEAF);
    stage.paint(
      polygon([
        [20, 41],
        [44, 41],
        [41, 56],
        [39, 58],
        [25, 58],
        [23, 56],
      ]),
      CLAY,
    );
    stage.paint(box(17, 36, 30, 7, 2.5), CLAY);
    stage.paint(ellipse(32, 37.5, 11, 1.6), SOIL);
    stage.face({
      y: stage.pose.typing ? 45 : 48,
      gap: 4,
      mouthDy: 3,
      ink: '#4a1f1c',
      blushDx: 2,
      blush: '#ff6f7ecc',
    });
  },
  hand(stage, side, x, y, active) {
    if (!active) return;
    paint(
      stage.canvas,
      polygon([
        [x - side * 4, y + 2],
        [x - side, y - 3],
        [x + side * 4, y - 3],
        [x + side * 3, y + 1],
        [x, y + 3],
      ]),
      LEAF,
    );
  },
};
