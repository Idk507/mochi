import {
  box,
  capsule,
  ellipse,
  intersect,
  paint,
  polygon,
  union,
  type PetDef,
  type Shape,
  type Stage,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

const CLEAR = { fill: '#f4f3ff', shade: '#c3c4f4', light: '#ffffff', outline: '#5d5896' };
const GREY = { fill: '#cdcee4', shade: '#9fa1c4', light: '#e8e9f5', outline: '#4d4a76' };
const CAP = { fill: '#7f78d6', shade: '#5a52ad', light: '#aaa5f0', outline: '#332d6b' };
const TRIM = { fill: '#ffe49a', shade: '#efbd66', outline: '#7a5a3a', depth: 2 };

/** Round puffs on top and a scalloped underside. */
const cloud: Shape = union(
  ellipse(19.5, 45, 8.5, 8),
  ellipse(31, 39, 11, 10.5),
  ellipse(43.5, 43.5, 9.5, 9),
  ellipse(13.5, 51, 5.5, 5),
  ellipse(50.5, 51, 5.5, 5),
  box(13, 46, 38, 9, 4),
  ellipse(22, 53, 6, 4.5),
  ellipse(32, 54, 6.5, 4.5),
  ellipse(42, 53, 6, 4.5),
);

function rainbow(stage: Stage): void {
  ['#ff7f9e', '#ffd24a', '#5fd6a2', '#5aa9ff'].forEach((fill, i) => {
    const r = 28 - i * 2;
    stage.paint(
      (x, y) => {
        const d = Math.hypot(x - 32, y - 49);
        return y < 47 && d <= r && d > r - 2;
      },
      { fill },
    );
  });
}

function rain(stage: Stage, frame: number): void {
  [19, 28, 37, 45].forEach((x, i) => {
    const drop = (frame + i * 2) % 4;
    const [cx, cy] = stage.at(x, 60 + drop);
    stage.canvas.stamp(['A', 'A', 'B'], Math.round(cx), Math.round(cy), {
      A: '#8bd4ff',
      B: '#2f6fb0',
    });
  });
}

/** A floppy nightcap perched to one side; the pom-pom follows the mood. */
function nightcap(stage: Stage, accent: number): void {
  const x = 50 - Math.max(0, accent) * 2;
  const y = 32 - accent * 7;
  const hat: Shape = union(
    polygon([
      [29, 32],
      [32, 26],
      [37, 22],
      [43, 23],
      [46, 26],
      [45, 31],
    ]),
    capsule(42, 25, x, y, 2),
  );
  stage.paint(hat, CAP);
  stage.paint(
    intersect(hat, (px, py) => (px + py) % 7 < 2 && py < 29 && px < 43),
    {
      fill: '#cfcbff',
    },
  );
  stage.paint(capsule(29.5, 33, 45, 31.5, 2), TRIM);
  stage.paint(ellipse(x + 0.5, y + 1, 3.3, 3.3), TRIM);
}

export const nimbus: PetDef = {
  meta: {
    id: 'nimbus',
    name: 'Nimbus',
    author: 'Mochi contributors',
    description: 'A small sleepy cloud in a nightcap who drifts along beside your work.',
    personality: { cheer: 0.6, energy: 0.15, chattiness: 0.35, curiosity: 0.5 },
  },
  shadow: 14,
  handAt: [23, 49],
  // The cloud floats, and rests with heavy eyelids.
  adjust(pose) {
    const bob = [0, -1, -2, -1][pose.frame % 4] ?? 0;
    const float = pose.anim === 'sleep' || pose.typing ? -2 : -4;
    const eyes = pose.anim === 'idle' ? 'half' : pose.eyes;
    const accent = pose.anim === 'think' ? pose.accent - 1 : pose.accent;
    return { ...pose, eyes, accent, y: pose.y + float + (pose.typing ? 0 : bob) };
  },
  draw(stage) {
    const { accent, anim, frame } = stage.pose;
    if (anim === 'celebrate' && frame > 1) rainbow(stage);
    const sky = anim === 'sad' || anim === 'worried' ? GREY : CLEAR;
    stage.paint(cloud, sky);
    // Soft creases where one puff tucks behind the next.
    stage.detail(['AA..', '..A.', '...A'], 23, 41, { A: sky.shade });
    stage.detail(['..AA', '.A..', 'A...'], 41, 40, { A: sky.shade });
    if (anim === 'sad') rain(stage, frame);
    nightcap(stage, accent);
    stage.face({ y: 45, gap: 5, mouthDy: 4, ink: '#3b3670', blushDx: 4 });
  },
  hand(stage, _side, x, y, active) {
    if (active) {
      paint(stage.canvas, union(ellipse(x, y, 3.8, 3.2), ellipse(x, y - 1.5, 2.5, 2.5)), CLEAR);
    }
  },
};
