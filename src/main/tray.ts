// The tray icon. Optional: some Linux desktops have none, and the app works without it.
import { Menu, nativeImage, Tray, type NativeImage } from 'electron';
import type { Logger } from './logger';
import { buildTrayMenu, type TrayActions, type TrayState } from './tray-menu';

export type PetTray = { refresh(): void; destroy(): void };

const FALLBACK_SIZE = 32;
const MAC_SIZE = 18;

/** A pink dot, used when the icon file is missing. Bitmaps are BGRA. */
function fallbackIcon(): NativeImage {
  const pixels = Buffer.alloc(FALLBACK_SIZE * FALLBACK_SIZE * 4);
  const centre = (FALLBACK_SIZE - 1) / 2;
  for (let y = 0; y < FALLBACK_SIZE; y += 1) {
    for (let x = 0; x < FALLBACK_SIZE; x += 1) {
      if (Math.hypot(x - centre, y - centre) > centre) continue;
      pixels.set([190, 160, 245, 255], (y * FALLBACK_SIZE + x) * 4);
    }
  }
  return nativeImage.createFromBitmap(pixels, { width: FALLBACK_SIZE, height: FALLBACK_SIZE });
}

function loadIcon(path: string, logger: Logger): NativeImage {
  let icon = nativeImage.createFromPath(path);
  if (icon.isEmpty()) {
    logger.warn('tray icon missing, using a placeholder', { path });
    icon = fallbackIcon();
  }
  // The macOS menu bar does not scale icons down itself.
  return process.platform === 'darwin'
    ? icon.resize({ width: MAC_SIZE, height: MAC_SIZE, quality: 'best' })
    : icon;
}

export function createTray(
  iconPath: string,
  getState: () => TrayState,
  actions: TrayActions,
  logger: Logger,
): PetTray | null {
  try {
    const tray = new Tray(loadIcon(iconPath, logger));
    tray.setToolTip('Mochi');
    const refresh = (): void => {
      if (tray.isDestroyed()) return;
      try {
        tray.setContextMenu(Menu.buildFromTemplate(buildTrayMenu(getState(), actions)));
      } catch (error) {
        logger.error('could not build the tray menu', error);
      }
    };
    // On Windows a left click is free for show/hide; elsewhere it opens the menu.
    if (process.platform === 'win32') tray.on('click', () => actions.run({ cmd: 'toggle' }));
    refresh();
    return {
      refresh,
      destroy: () => {
        if (!tray.isDestroyed()) tray.destroy();
      },
    };
  } catch (error) {
    logger.error('tray unavailable', error);
    return null;
  }
}
