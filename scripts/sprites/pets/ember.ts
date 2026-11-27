import {
  ellipse,
  paint,
  polygon,
  union,
  type PetDef,
  type Pose,
  type Shape,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

type Heat = { outer: string; middle: string; core: string; line: string };

const WARM: Heat = { outer: '#ff7a3c', middle: '#ffbe3d', core: '#fff2a8', line: '#8f2a22' };
const BRIGHT: Heat = { outer: '#ff8a34', middle: '#ffd23f', core: '#fffbd0', line: '#a3361d' };
const LOW: Heat = { outer: '#a8618f', middle: '#e08a86', core: '#ffd2b8', line: '#53294f' };
const COOL: Heat = { outer: '#c9574a', middle: '#f0925a', core: '#ffd89a', line: '#5e2430' };

function heatFor(pose: Pose): Heat {
  if (pose.anim === 'sad' || pose.anim === 'worried') return LOW;
  if (pose.anim === 'sleep') return COOL;
  return ['happy', 'celebrate', 'loved', 'dance'].includes(pose.anim) ? BRIGHT : WARM;
}

/** A single rounded flame with a curling tip; `k` shrinks it toward its base. */
function flame(tip: number, k: number): Shape {
  const points: [number, number][] = [
    [17, 47],
    [19, 40],
    [24, 35],
    [25, 30],
    [29, 33],
    [31 + tip * 0.4, 25],
    [36 + tip, 18],
    [36 + tip * 0.6, 27],
    [41, 33],
    [45, 39],
    [47, 47],
  ];
  const shrunk = points.map(([x, y]): [number, number] => [32 + (x - 32) * k, 57 - (57 - y) * k]);
  return union(polygon(shrunk), ellipse(32, 57 - 10 * k, 15.3 * k, 11 * k));
}

export const ember: PetDef = {
  meta: {
    id: 'ember',
    name: 'Ember',
    author: 'Mochi contributors',
    description: 'A tiny friendly flame that glows brighter whenever things go well.',
    personality: { cheer: 0.95, energy: 0.8, chattiness: 0.6, curiosity: 0.55 },
  },
  shadow: 15,
  handAt: [20, 47],
  faceY: 46,
  adjust(pose) {
    const size = pose.anim === 'sad' ? 0.88 : pose.anim === 'sleep' ? 0.92 : 1;
    const [sx, sy] = pose.squash;
    return { ...pose, squash: [sx * size, sy * size] };
  },
  draw(stage) {
    const { pose } = stage;
    const heat = heatFor(pose);
    const flicker = [0, 3, 0, -3][pose.frame % 4] ?? 0;
    const tip = pose.anim === 'sleep' ? 6 : flicker + pose.accent * 3;
    stage.paint(flame(tip, 1), { fill: heat.outer, outline: heat.line });
    stage.paint(flame(tip * 0.6, 0.76), { fill: heat.middle });
    stage.paint(ellipse(32, 49, 9.5, 7.5), { fill: heat.core });
    // Loose sparks drifting upward.
    if (pose.anim !== 'sleep' && pose.anim !== 'sad') {
      const rise = (pose.frame % 4) * 3;
      stage.detail(['.A.', 'ABA', '.A.'], 18, 32 - rise, { A: heat.outer, B: heat.core });
      stage.detail(['A', 'A'], 47, 31 - ((rise + 6) % 12), { A: heat.middle });
    }
    stage.face({
      y: pose.typing ? 45 : 46,
      gap: 4,
      mouthDy: 4,
      ink: '#4d1a22',
      blushDx: 3,
      blush: '#ff5f6ecc',
    });
  },
  hand(stage, _side, x, y, active) {
    if (!active) return;
    const heat = heatFor(stage.pose);
    paint(
      stage.canvas,
      union(
        ellipse(x, y, 3.4, 3.2),
        polygon([
          [x - 2.5, y - 1],
          [x + 1, y - 6],
          [x + 2.5, y - 1],
        ]),
      ),
      { fill: heat.middle, outline: heat.line },
    );
  },
};
