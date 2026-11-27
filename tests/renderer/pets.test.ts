import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { BOND_LEVEL_IDS, linePoolsSchema, OCCASION_KEYS } from '../../src/core/lines';
import { ANIMATIONS, checkSheet, petManifestSchema } from '../../src/core/petpack';
import { EMOTIONS } from '../../src/core/types';
import { renderPet, toPng } from '../../plugin/skills/hatch-pet/lib/index.cjs';
import { appIcon, trayIcon } from '../../scripts/sprites/icons';
import { BUILT_IN_PETS } from '../../scripts/sprites/index';
import { PETS, readJson, ROOT } from './helpers';

const IDS = ['bolt', 'ember', 'mochi', 'nimbus', 'pebble', 'sprout'];
const png = (file: string) => PNG.sync.read(readFileSync(file));
const pixels = (data: Uint8Array) => Buffer.from(data);

it('ships exactly the six built-in pets', () => {
  expect(readdirSync(PETS).sort()).toEqual(IDS);
  expect(BUILT_IN_PETS.map((pet) => pet.meta.id).sort()).toEqual(IDS);
});

describe.each(IDS)('built-in pet %s', (id) => {
  const folder = join(PETS, id);
  const pack = petManifestSchema.parse(readJson(join(folder, 'pet.json')));
  const sheet = png(join(folder, pack.spritesheet));

  it('is a valid pack with every animation', () => {
    expect(pack.id).toBe(id);
    expect(checkSheet(pack, sheet.width, sheet.height)).toEqual([]);
    expect(Object.keys(pack.animations).sort()).toEqual([...ANIMATIONS].sort());
    const preview = png(join(folder, 'preview.png'));
    expect([preview.width, preview.height]).toEqual([128, 128]);
  });

  it('has distinct, non-empty frames that move', () => {
    const { width, height } = pack.frame;
    const frame = (row: number, column: number) => {
      const out = new PNG({ width, height });
      PNG.bitblt(sheet, out, column * width, row * height, width, height, 0, 0);
      return out.data;
    };
    const signatures = Object.entries(pack.animations).map(([name, animation]) => {
      const frames = Array.from({ length: animation.frames }, (_, i) => frame(animation.row, i));
      for (const data of frames)
        expect(
          data.some((value) => value > 0),
          name,
        ).toBe(true);
      const unique = new Set(frames.map((data) => data.toString('base64')));
      expect(unique.size, `${name} should animate`).toBeGreaterThan(1);
      return [...unique].join();
    });
    expect(new Set(signatures).size).toBe(signatures.length);
  });

  it('matches what the generator draws today', () => {
    const definition = BUILT_IN_PETS.find((pet) => pet.meta.id === id);
    expect(definition).toBeDefined();
    if (!definition) return;
    const fresh = renderPet(definition);
    expect(pixels(fresh.sheet.data).equals(sheet.data), 'run `npm run sprites`').toBe(true);
    expect(pack.personality).toEqual(definition.meta.personality);
    expect(toPng(fresh.sheet).equals(toPng(renderPet(definition).sheet))).toBe(true);
  });

  it('speaks in its own voice for every key and bond level', () => {
    const lines = linePoolsSchema.parse(readJson(join(folder, 'lines.en.json')));
    expect(Object.keys(lines).sort()).toEqual([...EMOTIONS, ...OCCASION_KEYS].sort());
    for (const [key, levels] of Object.entries(lines)) {
      for (const level of BOND_LEVEL_IDS) {
        expect(levels[level]?.length, `${key}.${level}`).toBeGreaterThan(0);
      }
      const all = BOND_LEVEL_IDS.flatMap((level) => levels[level] ?? []);
      for (const line of all) {
        expect(line.length, line).toBeLessThanOrEqual(60);
        expect(line.replace(/\{(project|tool)\}/g, ''), line).not.toMatch(/[{}]/);
        expect(line).not.toMatch(/abandon|lonely|miss(ed)? you|your fault|you forgot/i);
      }
      // Something can still be said when no placeholder has a value.
      expect(
        key === 'alert' || key === 'done' || levels.new?.some((line) => !line.includes('{')),
        key,
      ).toBe(true);
    }
  });
});

it('keeps the app icons current and correctly sized', () => {
  for (const [file, canvas, size] of [
    ['icon.png', appIcon(), 512],
    ['tray.png', trayIcon(), 32],
  ] as const) {
    const image = png(join(ROOT, 'build', file));
    expect([image.width, image.height]).toEqual([size, size]);
    expect(pixels(canvas.data).equals(image.data), file).toBe(true);
  }
});
