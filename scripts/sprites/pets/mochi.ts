import {
  ellipse,
  intersect,
  paint,
  polygon,
  superellipse,
  union,
  type PetDef,
  type Shape,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

const DOUGH = { fill: '#ffcbd9', shade: '#f59dbb', light: '#fff1f4', outline: '#8f4263' };
const LEAF = { fill: '#8fd06f', shade: '#55a355', light: '#c9ee9c', outline: '#2f5c3a' };

/** A daifuku: a soft dome that settles into a wide, flat base. */
const body: Shape = union(
  intersect(superellipse(32, 50, 21, 19.5, 2.1), (_x, y) => y <= 50),
  intersect(superellipse(32, 50, 21, 8.3, 3), (_x, y) => y >= 50),
);

export const mochi: PetDef = {
  meta: {
    id: 'mochi',
    name: 'Mochi',
    author: 'Mochi contributors',
    description: 'A soft rice-cake blob with a tiny leaf, who loves green tests.',
    personality: { cheer: 0.85, energy: 0.5, chattiness: 0.5, curiosity: 0.6 },
  },
  shadow: 20,
  handAt: [19, 49],
  // Small round eyes keep the face dumpling-like.
  adjust: (pose) => (pose.eyes === 'open' ? { ...pose, eyes: 'dot' } : pose),
  draw(stage) {
    const { accent } = stage.pose;
    stage.paint(body, DOUGH);
    // Flour dusting and a glossy patch.
    stage.detail(['.WWW', 'WW..', 'W...'], 22, 37, { W: '#ffffff' });
    for (const [x, y] of [
      [41, 35],
      [45, 41],
      [18, 50],
    ] as const) {
      stage.detail(['W'], x, y, { W: '#fff6f8' });
    }
    // The leaf perks up when the mood is high and flops when it is low.
    const tipX = 46 + (accent < 0 ? 1 : -1) * Math.abs(accent) * 2;
    const tipY = 26 - accent * 5;
    const midY = (31 + tipY) / 2;
    stage.paint(
      polygon([
        [31, 31.5],
        [34, midY - 4],
        [40, tipY - 2],
        [tipX + 1, tipY],
        [41, midY + 2.5],
        [35, 33],
      ]),
      LEAF,
    );
    const [ax, ay] = stage.at(32.5, 31.5);
    const [bx, by] = stage.at(tipX - 3, tipY + 1);
    stage.canvas.line(ax, ay, bx, by, '#3f7f47');
    stage.face({ y: 45, gap: 6, mouthDy: 3 });
  },
  hand(stage, _side, x, y, active) {
    if (active) paint(stage.canvas, ellipse(x, y, 3.8, 3.5), DOUGH);
  },
};
