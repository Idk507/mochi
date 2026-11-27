import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { afterAll, describe, expect, it } from 'vitest';
import { linePoolsSchema } from '../../src/core/lines';
import { checkSheet, petManifestSchema } from '../../src/core/petpack';
import { readJson, ROOT } from './helpers';

const skill = join(ROOT, 'plugin', 'skills', 'hatch-pet');
const home = mkdtempSync(join(tmpdir(), 'mochi hatch '));
const review = join(home, 'review.png');

const hatch = (...extra: string[]) =>
  spawnSync(
    process.execPath,
    [join(skill, 'template.cjs'), '--lib', join(skill, 'lib'), '--review', review, ...extra],
    { env: { ...process.env, MOCHI_HOME: home }, encoding: 'utf8' },
  );

afterAll(() => rmSync(home, { recursive: true, force: true }));

// Drawing a whole pet in a child process is slow when every test file runs at once.
describe('hatch-pet skill', { timeout: 60_000 }, () => {
  it('turns the template into a valid pack with plain Node', () => {
    const result = hatch();
    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
    const folder = join(home, 'pets', 'dewdrop');
    const pack = petManifestSchema.parse(readJson(join(folder, 'pet.json')));
    const sheet = PNG.sync.read(readFileSync(join(folder, pack.spritesheet)));
    expect(checkSheet(pack, sheet.width, sheet.height)).toEqual([]);
    linePoolsSchema.parse(readJson(join(folder, 'lines.en.json')));
    expect(existsSync(join(folder, 'preview.png'))).toBe(true);
    expect(PNG.sync.read(readFileSync(review)).width).toBe(sheet.width * 6);
  });

  it('does not replace an existing pet unless forced', () => {
    const refused = hatch();
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('--force');
    expect(hatch('--force').status).toBe(0);
  });

  it('depends on nothing but Node', () => {
    const library = ['index', 'png', 'canvas', 'shapes', 'palette', 'face', 'fx', 'poses'];
    const more = ['poses-calm', 'poses-lively', 'poses-party', 'stage', 'render', 'pack', 'review'];
    const files = [...library, ...more].map((name) => join(skill, 'lib', `${name}.cjs`));
    for (const file of [...files, join(skill, 'template.cjs')]) {
      for (const [, name] of readFileSync(file, 'utf8').matchAll(/require\('([^']+)'\)/g)) {
        expect(name, file).toMatch(/^(node:|\.\/)/);
      }
    }
  });

  it('has the frontmatter and safety rules Claude needs', () => {
    const text = readFileSync(join(skill, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n');
    expect(text.startsWith('---\nname: hatch-pet\ndescription: ')).toBe(true);
    for (const needed of ['$ARGUMENTS', 'Original designs only', 'data only', 'doctor --pet']) {
      expect(text).toContain(needed);
    }
  });
});
