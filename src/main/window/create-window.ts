// The overlay BrowserWindow: transparent, on top, never stealing focus, locked down.
import { BrowserWindow, type WebContents } from 'electron';
import type { Rect } from '../../core/ipc';

export type PageSource = { preload: string; indexHtml: string; devUrl: string | undefined };

/** The pet only ever shows its own page: no navigation, popups, webviews or permissions. */
export function lockDown(contents: WebContents, isDev: boolean): void {
  const stay = (event: { preventDefault(): void }, url: string): void => {
    // The dev server reloads the page it is already on.
    if (!(isDev && url === contents.getURL())) event.preventDefault();
  };
  contents.on('will-navigate', (event) => stay(event, event.url));
  contents.on('will-redirect', (event) => event.preventDefault());
  contents.on('will-attach-webview', (event) => event.preventDefault());
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.session.setPermissionRequestHandler((_contents, _permission, callback) =>
    callback(false),
  );
  contents.session.setPermissionCheckHandler(() => false);
}

export function createOverlayWindow(
  bounds: Rect,
  page: PageSource,
  isPackaged: boolean,
): BrowserWindow {
  const window = new BrowserWindow({
    ...bounds,
    title: 'Mochi',
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false,
    acceptFirstMouse: true,
    useContentSize: true,
    // A panel can float above full-screen apps on macOS.
    ...(process.platform === 'darwin' ? { type: 'panel', hiddenInMissionControl: true } : {}),
    webPreferences: {
      preload: page.preload,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: !isPackaged,
    },
  });
  window.setAlwaysOnTop(true, 'screen-saver');
  if (process.platform === 'darwin') {
    window.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true,
      skipTransformProcessType: true,
    });
  } else if (process.platform === 'linux') {
    window.setVisibleOnAllWorkspaces(true);
  }
  lockDown(window.webContents, page.devUrl !== undefined);
  return window;
}

export function loadPage(window: BrowserWindow, page: PageSource): Promise<void> {
  return page.devUrl ? window.loadURL(page.devUrl) : window.loadFile(page.indexHtml);
}
