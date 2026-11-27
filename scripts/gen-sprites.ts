// `npm run sprites`: draws every built-in pet and the app icons. Output is deterministic.
// lines.en.json is written by hand and left untouched.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { toPng, writePack } from '../plugin/skills/hatch-pet/lib/index.cjs';
import { appIcon, trayIcon } from './sprites/icons';
import { BUILT_IN_PETS } from './sprites/index';

const root = resolve(__dirname, '..');

for (const pet of BUILT_IN_PETS) {
  writePack(join(root, 'pets', pet.meta.id), pet);
  console.log(`pets/${pet.meta.id}`);
}

const build = join(root, 'build');
mkdirSync(build, { recursive: true });
writeFileSync(join(build, 'icon.png'), toPng(appIcon()));
writeFileSync(join(build, 'tray.png'), toPng(trayIcon()));
console.log('build/icon.png, build/tray.png');
