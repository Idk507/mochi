// A tiny RGBA pixel canvas. Colours are '#rrggbb' or '#rrggbbaa'.
'use strict';

function parseColor(hex) {
  if (!/^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex)) throw new Error(`bad colour: ${hex}`);
  const n = (i) => parseInt(hex.slice(i, i + 2), 16);
  return [n(1), n(3), n(5), hex.length === 9 ? n(7) : 255];
}

function createCanvas(width, height) {
  const data = new Uint8Array(width * height * 4);
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;

  function blend(x, y, [r, g, b, a]) {
    if (!inside(x, y) || a === 0) return;
    const i = (y * width + x) * 4;
    const below = data[i + 3] / 255;
    const top = a / 255;
    const outAlpha = top + below * (1 - top);
    [r, g, b].forEach((value, k) => {
      data[i + k] = Math.round((value * top + data[i + k] * below * (1 - top)) / outAlpha);
    });
    data[i + 3] = Math.round(outAlpha * 255);
  }

  const set = (x, y, color) => blend(Math.round(x), Math.round(y), parseColor(color));
  const get = (x, y) => {
    if (!inside(x, y)) return [0, 0, 0, 0];
    return Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4));
  };

  function rect(x, y, w, h, color) {
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) set(x + i, y + j, color);
  }

  function line(x1, y1, x2, y2, color) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let s = 0; s <= steps; s += 1) {
      set(x1 + ((x2 - x1) * s) / steps, y1 + ((y2 - y1) * s) / steps, color);
    }
  }

  /** Draws a bitmap given as strings; each character looks up a colour, '.' is empty. */
  function stamp(rows, x, y, colors) {
    rows.forEach((row, j) => {
      [...row].forEach((key, i) => {
        if (key !== '.' && colors[key]) set(Math.round(x) + i, Math.round(y) + j, colors[key]);
      });
    });
  }

  /** Copies another canvas, enlarged by an integer factor (nearest neighbour). */
  function blit(source, dx, dy, scale = 1) {
    for (let y = 0; y < source.height * scale; y += 1) {
      for (let x = 0; x < source.width * scale; x += 1) {
        blend(dx + x, dy + y, source.get(Math.floor(x / scale), Math.floor(y / scale)));
      }
    }
  }

  return { width, height, data, set, get, rect, line, stamp, blit };
}

module.exports = { createCanvas, parseColor };
