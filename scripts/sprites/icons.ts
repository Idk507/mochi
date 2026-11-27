// App icon (512x512) and tray icon (32x32), both showing Mochi.
import {
  ANIMATION_SET,
  createCanvas,
  intersect,
  paint,
  polygon,
  renderFrame,
  superellipse,
  union,
  type Canvas,
} from '../../plugin/skills/hatch-pet/lib/index.cjs';
import { mochi } from './pets/mochi';

export function appIcon(): Canvas {
  // Painted at 64x64, then enlarged 8x so every art pixel stays square.
  const small = createCanvas(64, 64);
  paint(small, superellipse(32, 32, 31, 31, 4.2), {
    fill: '#fff0dc',
    shade: '#ffd9c4',
    light: '#fffaf0',
    outline: '#c98aa0',
    depth: 4,
  });
  const idle = ANIMATION_SET[0]?.poses[0];
  if (!idle) throw new Error('idle pose is missing');
  small.blit(renderFrame({ ...mochi, shadow: 18 }, idle), 0, -7);
  const icon = createCanvas(512, 512);
  icon.blit(small, 0, 0, 8);
  return icon;
}

/** Drawn at its real size so the face stays readable in the tray. */
export function trayIcon(): Canvas {
  const canvas = createCanvas(32, 32);
  const dough = { fill: '#ffc4d5', shade: '#f290b2', light: '#fff1f4', outline: '#6f2a4a' };
  paint(
    canvas,
    union(
      intersect(superellipse(16, 22, 15, 13.5, 2.1), (_x, y) => y <= 22),
      intersect(superellipse(16, 22, 15, 8, 3), (_x, y) => y >= 22),
    ),
    dough,
  );
  paint(
    canvas,
    polygon([
      [15, 10],
      [18, 4],
      [25, 1],
      [26, 3],
      [22, 9],
      [17, 11],
    ]),
    {
      fill: '#7fca62',
      outline: '#224a2f',
    },
  );
  const ink = { K: '#3a2038', W: '#ffffff' };
  canvas.stamp(['WKK', 'KKK', 'KKK', '.K.'], 9, 17, ink);
  canvas.stamp(['WKK', 'KKK', 'KKK', '.K.'], 20, 17, ink);
  canvas.stamp(['K....K', '.KKKK.'], 13, 22, ink);
  return canvas;
}
