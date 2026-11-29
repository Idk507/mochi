// Where the app's own files are, packaged or run from a checkout.
import { join, resolve } from 'node:path';

export type ResourceEnvironment = {
  isPackaged: boolean;
  resourcesPath: string;
  /** Folder of the built main script, `out/main`. */
  mainDir: string;
};

export function resolveResources({ isPackaged, resourcesPath, mainDir }: ResourceEnvironment) {
  const root = resolve(mainDir, '..', '..');
  return {
    root,
    petsDir: isPackaged ? join(resourcesPath, 'pets') : join(root, 'pets'),
    trayIcon: isPackaged ? join(resourcesPath, 'tray.png') : join(root, 'build', 'tray.png'),
    preload: join(mainDir, '..', 'preload', 'index.js'),
    indexHtml: join(mainDir, '..', 'renderer', 'index.html'),
    chatPreload: join(mainDir, '..', 'preload', 'chat.js'),
    chatHtml: join(mainDir, '..', 'renderer', 'chat.html'),
    /** Where `plugin/` and the marketplace file live, for installing the plugin. */
    pluginRoot: isPackaged ? join(resourcesPath, 'connect') : root,
    approveHook: isPackaged
      ? join(resourcesPath, 'connect', 'plugin', 'dist', 'approve.js')
      : join(root, 'plugin', 'dist', 'approve.js'),
  };
}
