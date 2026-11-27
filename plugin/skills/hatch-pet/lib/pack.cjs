// Writes a complete pet pack (data only: JSON and PNG files).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { encodePng } = require('./png.cjs');
const { renderPet, SIZE } = require('./render.cjs');

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

const EMOTION_MAP = {
  content: 'idle',
  focused: 'work',
  curious: 'think',
  excited: 'happy',
  happy: 'happy',
  proud: 'celebrate',
  relieved: 'happy',
  worried: 'worried',
  sad: 'sad',
  alert: 'wave',
  sleepy: 'sleep',
  startled: 'startled',
  loved: 'loved',
};

function buildManifest(meta, animations) {
  if (!ID_PATTERN.test(meta.id)) throw new Error(`bad pet id: ${meta.id}`);
  if (!meta.name || meta.name.length > 40) throw new Error('name must be 1-40 characters');
  if (!meta.description || meta.description.length > 200) {
    throw new Error('description must be 1-200 characters');
  }
  return {
    schemaVersion: 1,
    id: meta.id,
    name: meta.name,
    author: meta.author ?? 'me',
    version: meta.version ?? '1.0.0',
    description: meta.description,
    spritesheet: 'spritesheet.png',
    frame: { width: SIZE, height: SIZE },
    scale: meta.scale ?? 2,
    pixelArt: true,
    personality: meta.personality,
    animations,
    emotionMap: EMOTION_MAP,
  };
}

const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
const toPng = (canvas) => encodePng(canvas.width, canvas.height, canvas.data);

/** def holds the drawing functions and `meta`; `lines` is optional. */
function writePack(directory, def, lines) {
  const { sheet, preview, animations } = renderPet(def);
  const manifest = buildManifest(def.meta, animations);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'spritesheet.png'), toPng(sheet));
  fs.writeFileSync(path.join(directory, 'preview.png'), toPng(preview));
  writeJson(path.join(directory, 'pet.json'), manifest);
  if (lines) writeJson(path.join(directory, 'lines.en.json'), lines);
  return manifest;
}

module.exports = { writePack, buildManifest, toPng };
