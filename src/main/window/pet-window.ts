// Keeps the overlay window in step with the settings, and handles dragging and click-through.
import { app, screen, type BrowserWindow } from 'electron';
import { IPC, type Rect } from '../../core/ipc';
import type { Corner, Settings } from '../../core/settings';
import { MAIN } from '../constants';
import type { Logger } from '../logger';
import { createClickThrough } from './click-through';
import { createOverlayWindow, loadPage, type PageSource } from './create-window';
import { createDrag } from './drag';
import { clampPosition, reseat, resizeAround, resolveBounds } from './geometry';
import type { Displays, Point, Size } from './geometry';

export type PetWindowOptions = {
  page: PageSource;
  logger: Logger;
  getSettings(): Settings;
  getPetSize(): Size | null;
  /** The window ended up somewhere that should be remembered. `corner` is set after drags. */
  onMoved(position: Point, corner?: Corner): void;
  onDragEnd(): void;
  /** The window moved or changed size. */
  onBoundsChange?(): void;
  isQuitting(): boolean;
};

export type PetWindow = ReturnType<typeof createPetWindow>;

const displays = (): Displays => ({
  primary: screen.getPrimaryDisplay().workArea,
  all: screen.getAllDisplays().map((display) => display.workArea),
});

export function createPetWindow(options: PetWindowOptions) {
  const { page, logger } = options;
  const target = (): Rect => resolveBounds(options.getSettings(), options.getPetSize(), displays());
  const window: BrowserWindow = createOverlayWindow(target(), page, app.isPackaged);
  const clicks = createClickThrough(process.platform, window, () => screen.getCursorScreenPoint());
  let ready = false;
  let reloads = 0;

  const setBounds = (bounds: Rect): void => {
    const current = window.getBounds();
    const resized = current.width !== bounds.width || current.height !== bounds.height;
    // Some window managers ignore size changes on non-resizable windows.
    if (resized) window.setResizable(true);
    window.setBounds(bounds);
    if (resized) window.setResizable(false);
  };

  /**
   * Tucking away keeps the window: the page shrinks the pet to a small button, so there is
   * always something to click to bring it back.
   */
  const showOrHide = (): void => {
    if (!ready || window.isDestroyed() || window.isVisible()) return;
    window.showInactive();
    window.setAlwaysOnTop(true, 'screen-saver');
    clicks.start();
  };

  const cornerNow = (): Corner => {
    const { anchor, windowCorner } = options.getSettings();
    return anchor === 'free' ? windowCorner : anchor;
  };
  /** Tells the page which corner to draw the pet in. */
  const sendLayout = (corner: Corner = cornerNow()): void => {
    if (!window.isDestroyed()) window.webContents.send(IPC.layout, corner);
  };

  const drag = createDrag({
    getCursor: () => screen.getCursorScreenPoint(),
    getBounds: () => window.getBounds(),
    setBounds: (bounds) => window.setBounds(bounds),
    onEnd: (bounds, moved) => {
      if (window.isDestroyed()) return;
      clicks.setDragging(false);
      if (moved) {
        const pet = options.getPetSize() ?? MAIN.fallbackPetSize;
        const { position, corner } = reseat(bounds, pet, cornerNow(), displays());
        sendLayout(corner);
        setBounds({ ...bounds, ...position });
        options.onMoved(position, corner);
      }
      options.onDragEnd();
    },
  });

  /** Re-applies size, position and visibility after the settings or the pet change. */
  const apply = (): void => {
    if (window.isDestroyed()) return;
    // A drag owns the position, but tucking away still has to work.
    if (drag.isActive()) return showOrHide();
    sendLayout();
    const { anchor, windowPosition: saved } = options.getSettings();
    const bounds = target();
    const current = window.getBounds();
    const resized = bounds.width !== current.width || bounds.height !== current.height;
    const inPlace = !saved || (saved.x === current.x && saved.y === current.y);
    // Newly freed, or resized where it stands: the pet should not jump.
    if (anchor === 'free' && inPlace && (resized || !saved)) {
      const kept = resizeAround(current, bounds, cornerNow());
      const position = clampPosition(kept, bounds, displays());
      setBounds({ ...bounds, ...position });
      showOrHide();
      options.onMoved(position);
      return;
    }
    setBounds(bounds);
    showOrHide();
  };

  /** Displays changed: fit the screen again without overwriting the saved position. */
  const refit = (): void => {
    if (!window.isDestroyed() && !drag.isActive()) setBounds(target());
  };
  screen.on('display-added', refit);
  screen.on('display-removed', refit);
  screen.on('display-metrics-changed', refit);

  window.once('ready-to-show', () => {
    ready = true;
    showOrHide();
  });
  window.webContents.on('did-finish-load', () => {
    ready = true;
    showOrHide();
  });
  window.webContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) clicks.reset();
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    logger.error('renderer gone', details.reason);
    drag.end();
    reloads += 1;
    if (!options.isQuitting() && reloads <= MAIN.rendererReloadLimit) window.webContents.reload();
  });
  window.on('move', () => options.onBoundsChange?.());
  window.on('resize', () => options.onBoundsChange?.());
  window.on('close', (event) => {
    if (options.isQuitting()) return;
    event.preventDefault();
  });
  window.on('closed', () => {
    clicks.stop();
    screen.off('display-added', refit);
    screen.off('display-removed', refit);
    screen.off('display-metrics-changed', refit);
  });
  window.webContents.setVisualZoomLevelLimits(1, 1).catch(() => {});
  loadPage(window, page).catch((error: unknown) => logger.error('could not load the page', error));

  return {
    browserWindow: window,
    apply,
    send(channel: string, ...args: unknown[]): void {
      if (!window.isDestroyed()) window.webContents.send(channel, ...args);
    },
    setHitRegions: (regions: Rect[]): void => clicks.setRegions(regions),
    sendLayout: (): void => sendLayout(),
    corner: (): Corner => cornerNow(),
    /** The overlay never takes focus, except while the panel needs the keyboard. */
    setPanelOpen(open: boolean): void {
      // Linux window managers ignore focus changes made after creation.
      if (window.isDestroyed() || process.platform === 'linux') return;
      window.setFocusable(open);
      window.setSkipTaskbar(true);
      if (open) window.focus();
      else window.blur();
    },
    /** Returns false when a drag is already running. */
    startDrag(): boolean {
      if (window.isDestroyed() || !drag.start()) return false;
      clicks.setDragging(true);
      return true;
    },
    endDrag: (): void => drag.end(),
  };
}
