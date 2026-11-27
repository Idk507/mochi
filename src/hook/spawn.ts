// Starts the app as an independent process. Shared by the hook's auto-start and `mochi start`.
import { spawn, type ChildProcess } from 'node:child_process';
import { homedir } from 'node:os';

export function spawnDetached(command: string, args: readonly string[]): ChildProcess {
  const env = { ...process.env };
  // Set by some Electron hosts; it would make our Electron binary behave like plain Node.
  delete env['ELECTRON_RUN_AS_NODE'];
  const child = spawn(command, [...args], {
    detached: true,
    stdio: 'ignore',
    // `true` would ask Windows to hide the app's first window. A GUI program opens no console.
    windowsHide: false,
    // Never keep the user's project folder locked (Windows) by inheriting it as cwd.
    cwd: homedir(),
    env,
  });
  child.on('error', () => {});
  child.unref();
  return child;
}
