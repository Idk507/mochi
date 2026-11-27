import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkPet, pngSize } from '../../src/cli/checkPet';
import { checkPlugin, HOOK_EVENTS } from '../../src/cli/checkPlugin';
import { checkNode } from '../../src/cli/doctor';
import { REQUIRED_ANIMATIONS } from '../../src/core/petpack';
import { removeDir, ROOT, tempDir } from '../hook/helpers';
import { cli } from './harness';

let home = '';
beforeEach(() => {
  home = tempDir('doctor');
});
afterEach(() => removeDir(home));

/** Only the signature and IHDR size matter to the doctor. */
function pngHeader(width: number, height: number): Buffer {
  const header = Buffer.alloc(33);
  header.write('89504e470d0a1a0a0000000d49484452', 'hex');
  header.writeUInt32BE(width, 16);
  header.writeUInt32BE(height, 20);
  return header;
}

function writePet(id: string, sheet: Buffer, overrides: object = {}): void {
  const folder = join(home, 'pets', id);
  mkdirSync(folder, { recursive: true });
  const animations = Object.fromEntries(
    REQUIRED_ANIMATIONS.map((name, row) => [name, { row, frames: 4, fps: 4, loop: true }]),
  );
  const manifest = {
    schemaVersion: 1,
    id,
    name: 'Test',
    author: 'test',
    version: '1.0.0',
    description: 'A test pet',
    spritesheet: 'spritesheet.png',
    frame: { width: 64, height: 64 },
    scale: 2,
    pixelArt: true,
    personality: { cheer: 0.5, energy: 0.5, chattiness: 0.5, curiosity: 0.5 },
    animations,
    ...overrides,
  };
  writeFileSync(join(folder, 'pet.json'), JSON.stringify(manifest));
  writeFileSync(join(folder, 'spritesheet.png'), sheet);
}

const check = (id: string) => checkPet({ MOCHI_HOME: home }, join(ROOT, 'dist'), id);

describe('pet check', () => {
  it('accepts a good pack', () => {
    writePet('good', pngHeader(256, 448));
    expect(check('good')).toMatchObject([{ level: 'ok' }]);
    expect(pngSize(join(home, 'pets', 'good', 'spritesheet.png'))).toEqual({
      width: 256,
      height: 448,
    });
  });

  it('reports a sheet that is too small', () => {
    writePet('small', pngHeader(128, 128));
    const messages = check('small').map((entry) => entry.text);
    expect(messages.join('\n')).toContain('off sheet');
  });

  it('reports bad manifests, images and ids', () => {
    writePet('broken', Buffer.from('not a png, definitely not'));
    expect(check('broken')[0]?.text).toContain('not a valid PNG');
    writePet('wrong', pngHeader(256, 448), { id: 'other' });
    expect(check('wrong')[0]?.text).toContain('does not match');
    writePet('bad', pngHeader(256, 448), { scale: 99 });
    expect(check('bad')[0]?.text).toContain('pet.json scale');
    writePet('escape', pngHeader(1, 1), { spritesheet: '../x.png' });
    expect(check('escape')[0]).toMatchObject({ level: 'fail' });
    expect(check('missing')[0]?.text).toContain('No pet.json');
    expect(check('../..')[0]?.text).toContain('not a valid pet id');
  });
});

describe('doctor', () => {
  it('judges Node versions', () => {
    expect(checkNode('22.12.0').level).toBe('ok');
    expect(checkNode('24.0.0').level).toBe('ok');
    expect(checkNode('20.19.0').level).toBe('warn');
    expect(checkNode('18.20.0').level).toBe('warn');
    expect(checkNode('16.0.0').level).toBe('fail');
  });

  it('validates the real plugin wiring', () => {
    const checks = checkPlugin(join(ROOT, 'dist'));
    const hooks = checks.find((entry) => entry.text.startsWith('hooks.json'));
    expect(hooks).toEqual({
      level: 'ok',
      text: `hooks.json registers all ${HOOK_EVENTS.length} events`,
    });
  });

  it('finds a broken plugin', () => {
    mkdirSync(join(home, '.claude-plugin'), { recursive: true });
    mkdirSync(join(home, 'hooks'));
    writeFileSync(join(home, '.claude-plugin', 'plugin.json'), '{"name":"mochi"}');
    writeFileSync(join(home, 'hooks', 'hooks.json'), '{"hooks":{}}');
    const failures = checkPlugin(join(home, 'dist')).filter((entry) => entry.level === 'fail');
    expect(failures.map((entry) => entry.text).join('\n')).toContain('SessionStart');
    expect(failures).toHaveLength(4);
  });

  it('runs end to end with the app off and checks a pet', async () => {
    writePet('good', pngHeader(256, 448));
    const result = await cli(home, ['doctor', '--pet', 'good'], {
      cliDir: join(home, 'nowhere', 'dist'),
    });
    expect(result.code).toBe(0);
    expect(result.out).toContain('[warn] Mochi is not running');
    expect(result.out).toContain('Pet "good" is valid');
    expect(existsSync(join(home, 'pets'))).toBe(true);
  });

  it('fails for a missing pet and rejects bad usage', async () => {
    expect((await cli(home, ['doctor', '--pet', 'ghost'])).code).toBe(1);
    expect((await cli(home, ['doctor', '--pet'])).code).toBe(2);
    expect((await cli(home, ['doctor', '--wat'])).code).toBe(2);
  });
});
