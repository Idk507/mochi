// Mochi pet drawing library. No dependencies outside Node.
'use strict';
const canvas = require('./canvas.cjs');
const shapes = require('./shapes.cjs');
const palette = require('./palette.cjs');
const face = require('./face.cjs');
const fx = require('./fx.cjs');
const poses = require('./poses.cjs');
const stage = require('./stage.cjs');
const render = require('./render.cjs');
const pack = require('./pack.cjs');
const png = require('./png.cjs');
const review = require('./review.cjs');

module.exports = {
  createCanvas: canvas.createCanvas,
  parseColor: canvas.parseColor,
  ellipse: shapes.ellipse,
  superellipse: shapes.superellipse,
  box: shapes.box,
  capsule: shapes.capsule,
  polygon: shapes.polygon,
  union: shapes.union,
  intersect: shapes.intersect,
  subtract: shapes.subtract,
  paint: shapes.paint,
  COMMON: palette.COMMON,
  mix: palette.mix,
  ramp: palette.ramp,
  drawFace: face.drawFace,
  drawFx: fx.drawFx,
  FX_KINDS: fx.FX_KINDS,
  ANIMATION_SET: poses.ANIMATION_SET,
  createStage: stage.createStage,
  renderFrame: render.renderFrame,
  renderPet: render.renderPet,
  SIZE: render.SIZE,
  writePack: pack.writePack,
  buildManifest: pack.buildManifest,
  toPng: pack.toPng,
  encodePng: png.encodePng,
  writeReview: review.writeReview,
};
