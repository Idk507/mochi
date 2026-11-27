// Finds the Mochi project next to the CLI, and what is needed to run it.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { readJson, readLaunchInfo } from '../hook/files';
import { dataPaths } from '../shared/paths';

const PACKAGE_NAME = 'mochi-pet';

/** Walks up from `dist/` or `plugin/dist/` to the project folder. */
export function findAppRoot(from: string): string | null {
  let directory = from;
  for (let depth = 0; depth < 5; depth++) {
    const manifest = readJson(join(directory, 'package.json'));
    if (
      typeof manifest === 'object' &&
      manifest !== null &&
      'name' in manifest &&
      manifest.name === PACKAGE_NAME
    ) {
      return directory;
    }
    directory = dirname(directory);
  }
  return null;
}

/**
 * Reads Electron's own record of its binary. Deliberately does not `require('electron')`,
 * which would try to download a missing runtime.
 */
export function electronBinary(root: string): string | null {
  const home = join(root, 'node_modules', 'electron');
  try {
    const binary = join(home, 'dist', readFileSync(join(home, 'path.txt'), 'utf8').trim());
    return existsSync(binary) ? binary : null;
  } catch {
    return null;
  }
}

export type LaunchPlan = { command: string; args: string[] } | { problems: string[] };

export function planLaunch(env: NodeJS.ProcessEnv, cliDir: string): LaunchPlan {
  const launch = readLaunchInfo(dataPaths(env).launch);
  if (launch && (!isAbsolute(launch.command) || existsSync(launch.command))) {
    return { command: launch.command, args: launch.args };
  }
  const root = findAppRoot(cliDir);
  if (!root) {
    return {
      problems: [
        'Cannot find the Mochi app. It records how to start itself the first time it runs,',
        'so start it once from the project folder: npm install, npm run build, npm start.',
      ],
    };
  }
  const problems: string[] = [];
  if (!existsSync(join(root, 'out', 'main', 'index.js'))) {
    problems.push(`The app is not built. Run "npm run build" in ${root}`);
  }
  const binary = electronBinary(root);
  if (!binary) {
    problems.push(
      `Electron's runtime is not installed. Run "npm install" and then`,
      `"npx install-electron --no" in ${root}`,
    );
  }
  return binary && problems.length === 0 ? { command: binary, args: [root] } : { problems };
}
