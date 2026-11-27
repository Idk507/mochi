import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PACK_LIMITS } from '../../src/main/constants';
import { readImageInfo } from '../../src/main/pets/image-info';
import { createPetPacks } from '../../src/main/pets/pack-loader';
import { PackError, readPackFile, resolvePackDir } from '../../src/main/pets/safe-file';
import { manifest, png, recordingLogger, tempDir, writePack } from './helpers';

function setup() {
  const root = tempDir();
  const builtInDir = join(root, 'app pets');
  const userDir = join(root, 'user pets');
  mkdirSync(builtInDir);
  mkdirSync(userDir);
  writePack(builtInDir, 'mochi');
  const logger = recordingLogger();
  const packs = createPetPacks({ builtInDir, userDir, logger });
  return { root, builtInDir, userDir, logger, packs };
}

describe('loading', () => {
  it('loads a pack with its sheet as a data URL', () => {
    const { packs } = setup();
    const pet = packs.load('mochi');
    expect(pet?.builtIn).toBe(true);
    expect(pet?.assets.sheet).toMatch(/^data:image\/png;base64,/);
    expect(pet?.preview).toBeNull();
    expect(pet?.lines).toEqual({});
  });

  it('lets a user pack override a built-in one', () => {
    const { packs, userDir } = setup();
    const dir = writePack(userDir, 'mochi', { name: 'My Mochi' });
    writeFileSync(join(dir, 'preview.png'), png(128, 128));
    writeFileSync(join(dir, 'lines.en.json'), JSON.stringify({ done: { new: ['Ta-da!'] } }));
    const pet = packs.load('mochi');
    expect(pet?.builtIn).toBe(false);
    expect(pet?.assets.manifest.name).toBe('My Mochi');
    expect(pet?.lines).toEqual({ done: { new: ['Ta-da!'] } });
    expect(packs.list()).toEqual([
      expect.objectContaining({ id: 'mochi', name: 'My Mochi', builtIn: false }),
    ]);
    expect(packs.list()[0]?.preview).toMatch(/^data:image\/png/);
  });

  it('accepts a pet.json saved with a byte order mark', () => {
    const { packs, userDir } = setup();
    const dir = writePack(userDir, 'cat');
    const json = JSON.stringify(manifest('cat'));
    writeFileSync(join(dir, 'pet.json'), `${String.fromCharCode(0xfeff)}${json}`);
    expect(packs.load('cat')?.assets.manifest.id).toBe('cat');
  });

  it('lists the default pet first, skipping broken packs', () => {
    const { packs, builtInDir, userDir } = setup();
    writePack(builtInDir, 'bolt');
    writePack(userDir, 'zed');
    writePack(userDir, 'broken', { schemaVersion: 9 });
    writeFileSync(join(userDir, 'stray.txt'), 'not a pack');
    expect(packs.list().map((pet) => pet.id)).toEqual(['mochi', 'bolt', 'zed']);
  });

  it('keeps a pack whose optional files are bad', () => {
    const { packs, userDir, logger } = setup();
    const dir = writePack(userDir, 'cat');
    writeFileSync(join(dir, 'lines.en.json'), '{"done": 5}');
    writeFileSync(join(dir, 'preview.png'), 'not an image');
    expect(packs.load('cat')).toMatchObject({ lines: {}, preview: null });
    expect(logger.entries.join()).toContain('ignoring lines.en.json');
  });

  it('falls back to the built-in of the same id, then to the default pet', () => {
    const { packs, userDir } = setup();
    writePack(userDir, 'mochi', { scale: 99 });
    expect(packs.load('mochi')?.builtIn).toBe(true);
    expect(packs.load('ghost')).toBeNull();
    expect(packs.loadWithFallback('ghost')?.assets.manifest.id).toBe('mochi');
  });

  it('returns null, without throwing, when there is no pet at all', () => {
    const logger = recordingLogger();
    const packs = createPetPacks({ builtInDir: 'missing', userDir: 'missing too', logger });
    expect(packs.loadWithFallback('mochi')).toBeNull();
    expect(packs.list()).toEqual([]);
  });

  it('reports each problem once', () => {
    const { packs, userDir, logger } = setup();
    writePack(userDir, 'bad', { id: 'other' });
    packs.load('bad');
    packs.load('bad');
    expect(logger.entries.filter((entry) => entry.includes('invalid pet pack'))).toHaveLength(1);
  });

  it.each([
    ['an id that differs from the folder', { id: 'other' }],
    ['a missing required animation', { animations: {} }],
    ['a sheet that is too small', { frame: { width: 512, height: 512 } }],
    ['a missing sheet', { spritesheet: 'nope.png' }],
  ])('rejects %s', (_name, overrides) => {
    const { packs, userDir } = setup();
    writePack(userDir, 'cat', overrides);
    expect(packs.load('cat')).toBeNull();
  });

  it('rejects oversized and non-image sheets', () => {
    const { packs, userDir } = setup();
    const dir = writePack(userDir, 'cat');
    writeFileSync(join(dir, 'spritesheet.png'), 'GIF89a');
    expect(packs.load('cat')).toBeNull();
    writeFileSync(join(dir, 'spritesheet.png'), Buffer.alloc(PACK_LIMITS.sheetBytes + 1));
    expect(packs.load('cat')).toBeNull();
    writeFileSync(join(dir, 'pet.json'), ' '.repeat(PACK_LIMITS.manifestBytes + 1));
    expect(packs.load('cat')).toBeNull();
  });
});

describe('hostile input', () => {
  it.each([
    '../mochi',
    '..\\mochi',
    '..',
    '.',
    '',
    'a/b',
    'C:\\Windows',
    '/etc',
    'MOCHI',
    'mochi.',
    'mochi\0',
    'x'.repeat(40),
  ])('ignores the id %j', (id) => {
    const { packs, builtInDir } = setup();
    expect(resolvePackDir(builtInDir, id)).toBeNull();
    expect(packs.load(id)).toBeNull();
  });

  it.each([
    '../secret.png',
    '..\\secret.png',
    '/etc/passwd.png',
    'C:\\secret.png',
    'sub/sheet.png',
    '.png.exe',
    'sheet.svg',
    'sheet.png\0.js',
  ])('rejects the spritesheet name %j', (spritesheet) => {
    const { packs, userDir } = setup();
    writeFileSync(join(userDir, 'secret.png'), png(512, 512));
    writePack(userDir, 'cat', { spritesheet });
    expect(packs.load('cat')).toBeNull();
  });

  it('only reads plain files directly inside the pack', () => {
    const { builtInDir } = setup();
    const dir = resolvePackDir(builtInDir, 'mochi')!;
    mkdirSync(join(dir, 'folder.png'));
    for (const name of ['..', '.', '../mochi/pet.json', resolve(dir, 'pet.json'), 'folder.png']) {
      expect(() => readPackFile(dir, name, 1000)).toThrow(PackError);
    }
  });

  it('refuses a pack folder that links outside the pets folder', () => {
    const { packs, root, userDir, logger } = setup();
    writePack(join(root, 'elsewhere'), 'sneaky');
    // A junction needs no special rights on Windows; other systems ignore the type.
    symlinkSync(join(root, 'elsewhere', 'sneaky'), join(userDir, 'sneaky'), 'junction');
    expect(packs.load('sneaky')).toBeNull();
    expect(logger.entries.join()).toContain('links outside');
  });

  it('refuses a file that links outside the pack', (context) => {
    const { packs, root, userDir } = setup();
    const dir = writePack(userDir, 'cat', { spritesheet: 'link.png' });
    writeFileSync(join(root, 'outside.png'), png(512, 512));
    try {
      symlinkSync(join(root, 'outside.png'), join(dir, 'link.png'), 'file');
    } catch {
      context.skip(); // Windows without Developer Mode cannot create file links.
    }
    expect(packs.load('cat')).toBeNull();
  });
});

describe('image headers', () => {
  const webp = (chunk: string, write: (data: Buffer) => void): Buffer => {
    const data = Buffer.alloc(40);
    data.write('RIFF', 0, 'latin1');
    data.write(`WEBP${chunk}`, 8, 'latin1');
    write(data);
    return data;
  };
  const size = { width: 320, height: 200, mime: 'image/webp' };

  it('reads PNG and all three WebP layouts', () => {
    expect(readImageInfo(png(64, 32))).toMatchObject({ width: 64, height: 32 });
    const extended = webp('VP8X', (data) => {
      data.writeUIntLE(319, 24, 3);
      data.writeUIntLE(199, 27, 3);
    });
    const lossless = webp('VP8L', (data) => {
      data[20] = 0x2f;
      data.writeUInt32LE(319 | (199 << 14), 21);
    });
    const lossy = webp('VP8 ', (data) => {
      data.writeUIntLE(0x2a019d, 23, 3);
      data.writeUInt16LE(320, 26);
      data.writeUInt16LE(200, 28);
    });
    for (const data of [extended, lossless, lossy]) expect(readImageInfo(data)).toEqual(size);
  });

  it('rejects everything else', () => {
    for (const data of [Buffer.alloc(0), Buffer.alloc(64), png(0, 4), webp('JUNK', () => {})]) {
      expect(readImageInfo(data)).toBeNull();
    }
  });
});
