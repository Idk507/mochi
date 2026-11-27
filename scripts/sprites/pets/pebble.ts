import {
  capsule,
  ellipse,
  intersect,
  paint,
  polygon,
  union,
  type PetDef,
  type Shape,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

const STONE = { fill: '#b6b3c0', shade: '#8a859e', light: '#e3e1ea', outline: '#433c57' };
const MOSS = { fill: '#93c25a', shade: '#628f45', light: '#c8e485', outline: '#34502c' };

const stone: Shape = polygon([
  [14, 52],
  [15, 46],
  [19, 40],
  [25, 35],
  [33, 33],
  [40, 35],
  [45, 39],
  [49, 47],
  [50, 53],
  [46, 57],
  [38, 58],
  [22, 58],
  [16, 56],
]);

/** A mossy cap that drips unevenly down the sides. */
const moss: Shape = intersect(
  union(ellipse(31, 34, 17, 8), ellipse(19, 41, 4.5, 5), ellipse(43, 38, 4, 4)),
  union(stone, ellipse(30, 35, 11, 4.5)),
);

export const pebble: PetDef = {
  meta: {
    id: 'pebble',
    name: 'Pebble',
    author: 'Mochi contributors',
    description: 'A mossy little stone. Steady, unhurried and quietly on your side.',
    personality: { cheer: 0.55, energy: 0.2, chattiness: 0.2, curiosity: 0.35 },
  },
  shadow: 21,
  handAt: [21, 51],
  faceY: 47,
  draw(stage) {
    const { accent, anim } = stage.pose;
    stage.paint(stone, STONE);
    for (const [x, y] of [
      [18, 51],
      [44, 49],
      [41, 54],
      [23, 55],
      [46, 53],
    ] as const) {
      stage.detail(['DD'], x, y, { D: '#8a859e' });
    }
    stage.detail(['WW', 'W.'], 19, 46, { W: '#f4f3f8' });
    stage.paint(moss, MOSS);
    for (const [x, y] of [
      [24, 33],
      [33, 36],
      [19, 39],
      [29, 31],
    ] as const) {
      stage.detail(['L.', '.L'], x, y, { L: '#d6ee9b' });
    }
    // One tiny flower that nods with the mood.
    const x = 40 + accent * 3;
    const y = accent < -0.5 ? 29 : 24;
    stage.paint(capsule(38, 34, x, y + 1, 0.9), MOSS);
    stage.paint(ellipse(35.5, 30, 3, 1.8), MOSS);
    const petals = anim === 'sleep' ? ['.W.', 'WWW', '.Y.'] : ['.WW.', 'WYYW', 'WYYW', '.WW.'];
    const [fx, fy] = stage.at(x, y);
    paint(stage.canvas, ellipse(fx, fy, 3.4, 3.4), { fill: '#00000000', outline: '#4b3d63' });
    stage.detail(petals, x, y, { W: '#ffffff', Y: '#ffd24a' });
    stage.face({
      y: stage.pose.typing ? 46 : 47,
      gap: 6,
      mouthDy: 4,
      ink: '#2f2942',
      blushDx: 3,
      blush: '#ff8fa8aa',
    });
  },
  hand(stage, _side, x, y, active) {
    if (active) paint(stage.canvas, ellipse(x, y, 4, 3.2), STONE);
  },
};
