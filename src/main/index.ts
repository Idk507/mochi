// Entry point: platform setup, single instance and app lifecycle.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { app, Menu } from 'electron';
import { dataPaths } from '../shared/paths';
import { MAIN } from './constants';
import { createFileLogger } from './logger';
import { startRuntime, type Runtime } from './runtime';
import { ownAppImage } from './system/launch';
import { linuxSwitches, RESTARTED_ENV, waylandRestartArgs } from './system/linux';

const paths = dataPaths();
const logger = createFileLogger(paths.log);

process.on('uncaughtException', (error) => logger.error('uncaught exception', error));
process.on('unhandledRejection', (reason) => logger.error('unhandled rejection', reason));

/** True when a replacement process was started and this one must exit. */
function prepareLinux(): boolean {
  for (const [name, value] of linuxSwitches(process.env)) {
    app.commandLine.appendSwitch(name, value);
  }
  const args = waylandRestartArgs(process.argv, process.env);
  if (!args) return false;
  const command = ownAppImage(process.env, process.execPath, app.isPackaged) ?? process.execPath;
  const env = { ...process.env, [RESTARTED_ENV]: '1' };
  const child = spawn(command, args, { detached: true, stdio: 'ignore', env });
  child.on('error', (error) => logger.error('could not restart under X11', error));
  child.unref();
  return child.pid !== undefined;
}

function main(): void {
  // A separate MOCHI_HOME also gets its own single-instance lock and Electron profile.
  if (process.env['MOCHI_HOME']) app.setPath('userData', join(paths.root, 'electron'));
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }
  app.setAppUserModelId(MAIN.appId);
  // Even a frameless window obeys the default menu's shortcuts: zooming would break the hit
  // regions, and Cmd+Q would quit without pausing auto-start.
  Menu.setApplicationMenu(null);
  let runtime: Runtime | null = null;
  app.on('second-instance', () => runtime?.wake());
  // The pet lives on without windows or focus; only quitting ends it.
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => runtime?.shutdown());
  app.on('will-quit', () => runtime?.shutdown());
  process.on('SIGINT', () => app.quit());
  process.on('SIGTERM', () => app.quit());

  app
    .whenReady()
    .then(() => {
      app.dock?.hide();
      runtime = startRuntime(logger);
    })
    .catch((error: unknown) => {
      // Without a window or daemon there is nothing to keep alive.
      logger.error('startup failed', error);
      app.exit(1);
    });
}

if (process.platform === 'linux' && prepareLinux()) app.exit(0);
else main();
