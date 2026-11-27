// A stage maps a pet's own coordinates through the current pose (offset, squash, lean).
'use strict';
const { paint } = require('./shapes.cjs');
const { drawFace } = require('./face.cjs');

const CENTER = 32;
const GROUND = 58;

function createStage(canvas, pose) {
  const [sx, sy] = pose.squash;

  /** Local point -> canvas point. */
  function at(x, y) {
    const lift = (GROUND - y) / 32;
    return [
      CENTER + (x - CENTER) * sx + pose.lean * lift + pose.x,
      GROUND + (y - GROUND) * sy + pose.y,
    ];
  }

  /** Wraps a local shape so that it can be painted in canvas space. */
  const place = (shape) => (px, py) => {
    const y = GROUND + (py - pose.y - GROUND) / sy;
    const lift = (GROUND - y) / 32;
    const x = CENTER + (px - pose.x - pose.lean * lift - CENTER) / sx;
    return shape(x, y);
  };

  return {
    canvas,
    pose,
    at,
    place,
    /** Paints a shape given in local coordinates. */
    paint: (shape, style) => paint(canvas, place(shape), style),
    /** Draws eyes and mouth; `look.x`/`look.y` are local coordinates. */
    face: (look, changes = {}) => {
      const [x, y] = at(look.x ?? CENTER, look.y);
      drawFace(canvas, { ...look, x, y }, { ...pose, ...changes });
    },
    /** Bitmap detail anchored to a local point. */
    detail: (rows, x, y, colors) => {
      const [cx, cy] = at(x, y);
      canvas.stamp(
        rows,
        Math.round(cx - rows[0].length / 2),
        Math.round(cy - rows.length / 2),
        colors,
      );
    },
  };
}

module.exports = { createStage, CENTER, GROUND };
