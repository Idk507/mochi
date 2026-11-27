import {
  box,
  capsule,
  ellipse,
  paint,
  type PetDef,
  type Pose,
} from '../../../plugin/skills/hatch-pet/lib/index.cjs';

const TIN = { fill: '#a9c4d6', shade: '#7393b3', light: '#e6f4fb', outline: '#2e3a58' };
const COPPER = { fill: '#f0a661', shade: '#c4703f', light: '#ffd9a8', outline: '#6b3320' };
const SCREEN = { fill: '#1d2540', shade: '#151b30', outline: '#2e3a58', depth: 2 };

const LAMP: Record<string, string> = {
  idle: '#5ef0e0',
  blink: '#5ef0e0',
  think: '#b48cff',
  work: '#5fe39a',
  wave: '#ffc531',
  worried: '#ff8a3d',
  sad: '#6f8ff5',
  sleep: '#6c7799',
  startled: '#ff5c5c',
  loved: '#ff6f9d',
  dragged: '#ff8a3d',
};
const PARTY = ['#ffd24a', '#ff6f9d', '#5ef0e0', '#b48cff'];

/** The antenna lamp tells the mood at a glance. */
const lampColor = (pose: Pose): string =>
  LAMP[pose.anim] ?? PARTY[pose.frame % PARTY.length] ?? '#5ef0e0';

export const bolt: PetDef = {
  meta: {
    id: 'bolt',
    name: 'Bolt',
    author: 'Mochi contributors',
    description: 'A small tin robot with a glowing antenna and plenty to say.',
    personality: { cheer: 0.7, energy: 0.9, chattiness: 0.85, curiosity: 0.75 },
  },
  shadow: 15,
  handAt: [14, 52],
  reach: 23,
  faceY: 33,
  draw(stage) {
    const { pose } = stage;
    const glow = lampColor(pose);
    const tipX = 32 + pose.accent * 4;
    const tipY = pose.accent < -0.5 ? 20 : 17;
    stage.paint(capsule(32, 26, tipX, tipY + 2, 1), TIN);
    const bright = pose.anim !== 'sleep' && pose.frame % 2 === 0;
    stage.paint(ellipse(tipX, tipY, bright ? 7 : 5.5, bright ? 7 : 5.5), { fill: `${glow}44` });
    stage.paint(ellipse(tipX, tipY, 3.6, 3.6), { fill: glow, outline: TIN.outline });
    stage.detail(['WW', 'W.'], tipX - 1, tipY - 1, { W: '#ffffff' });
    // Feet, torso, then the head on top.
    stage.paint(box(23, 54, 7, 4, 1.5), COPPER);
    stage.paint(box(34, 54, 7, 4, 1.5), COPPER);
    stage.paint(box(23, 44, 18, 11, 4), TIN);
    stage.detail(['..YY', '.YY.', 'YYYY', '.YY.', 'YY..'], 32, 50, { Y: '#ffd24a' });
    stage.paint(ellipse(16.5, 35, 3.2, 4.5), COPPER);
    stage.paint(ellipse(47.5, 35, 3.2, 4.5), COPPER);
    stage.paint(box(17.5, 24, 29, 22, 7), TIN);
    stage.paint(box(21, 27, 22, 16, 4), SCREEN);
    stage.detail(['W..', '.W.', '..W'], 24, 30, { W: '#ffffff30' });
    stage.face(
      {
        y: 33,
        gap: 4,
        mouthDy: 4,
        ink: '#6ff7ea',
        shine: '#ffffff',
        mouthFill: '#2fa7ad',
        blush: '#ff6f9d99',
        blushDx: 1,
      },
      { brows: pose.brows === 'raised' ? null : pose.brows },
    );
  },
  hand(stage, side, x, y) {
    const [sx, sy] = stage.at(32 + side * 9, 48);
    paint(stage.canvas, capsule(sx, sy, x, y, 1.4), TIN);
    paint(stage.canvas, ellipse(x, y, 3.2, 3.2), COPPER);
    stage.canvas.set(Math.round(x + side), Math.round(y - 1), COPPER.outline);
  },
};
