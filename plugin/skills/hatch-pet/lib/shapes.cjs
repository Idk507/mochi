// Shapes are functions (x, y) => boolean. paint() turns one into shaded, outlined pixel art.
'use strict';

const ellipse = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

/** n = 2 is an ellipse; higher values are boxier, lower values are pointier. */
const superellipse = (cx, cy, rx, ry, n) => (x, y) =>
  Math.abs((x - cx) / rx) ** n + Math.abs((y - cy) / ry) ** n <= 1;

/** Rectangle with top-left (left, top) and optional corner radius. */
const box =
  (left, top, w, h, r = 0) =>
  (x, y) => {
    if (x < left || y < top || x > left + w || y > top + h) return false;
    const dx = Math.max(left + r - x, 0, x - (left + w - r));
    const dy = Math.max(top + r - y, 0, y - (top + h - r));
    return dx * dx + dy * dy <= r * r;
  };

/** Thick line with round ends. */
const capsule = (x1, y1, x2, y2, r) => (x, y) => {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const length = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / length));
  return (x - x1 - t * vx) ** 2 + (y - y1 - t * vy) ** 2 <= r * r;
};

const polygon = (points) => (x, y) => {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const union =
  (...shapes) =>
  (x, y) =>
    shapes.some((s) => s(x, y));
const intersect =
  (...shapes) =>
  (x, y) =>
    shapes.every((s) => s(x, y));
const subtract =
  (base, ...holes) =>
  (x, y) =>
    base(x, y) && !holes.some((s) => s(x, y));

/**
 * style: { fill, outline?, shade?, light?, depth? }
 * `shade` fills a rim on the lower right, `light` a thin rim on the upper left.
 */
function paint(canvas, shape, style) {
  const { fill, outline, shade, light, depth = 3 } = style;
  const has = (x, y) => shape(x + 0.5, y + 0.5);
  const mask = [];
  for (let y = -1; y <= canvas.height; y += 1) {
    for (let x = -1; x <= canvas.width; x += 1) if (has(x, y)) mask.push([x, y]);
  }
  for (const [x, y] of mask) {
    let color = fill;
    if (light && !has(x - 2, y - 2) && has(x + 1, y + 1)) color = light;
    if (shade && !has(x + Math.ceil(depth / 2), y + depth)) color = shade;
    canvas.set(x, y, color);
  }
  if (!outline) return;
  const filled = new Set(mask.map(([x, y]) => `${x},${y}`));
  const edge = new Map();
  for (const [x, y] of mask) {
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      if (!filled.has(`${nx},${ny}`)) edge.set(`${nx},${ny}`, [nx, ny]);
    }
  }
  for (const [x, y] of edge.values()) canvas.set(x, y, outline);
}

module.exports = {
  ellipse,
  superellipse,
  box,
  capsule,
  polygon,
  union,
  intersect,
  subtract,
  paint,
};
