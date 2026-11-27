// Mochi's data directory, identical on Windows, macOS and Linux. MOCHI_HOME overrides it (tests).
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export function dataDir(env: NodeJS.ProcessEnv = process.env): string {
  const custom = env['MOCHI_HOME'];
  // Electron rejects relative paths, so an override is always made absolute.
  return custom ? resolve(custom) : join(homedir(), '.mochi');
}

export function dataPaths(env: NodeJS.ProcessEnv = process.env) {
  const root = dataDir(env);
  return {
    root,
    daemon: join(root, 'daemon.json'),
    launch: join(root, 'launch.json'),
    state: join(root, 'state.json'),
    pets: join(root, 'pets'),
    logs: join(root, 'logs'),
    log: join(root, 'logs', 'mochi.log'),
  };
}
