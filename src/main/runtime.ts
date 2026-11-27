// Builds the running app: controller, window, tray and daemon.
import { app, shell } from 'electron';
import * as brain from '../core/brain';
import { APP_VERSION } from '../core/config';
import { IPC } from '../core/ipc';
import en from '../core/lines/en.json';
import { linePoolsSchema } from '../core/lines';
import { dataPaths } from '../shared/paths';
import { MAIN } from './constants';
import { createController, type Controller } from './controller';
import { registerIpc } from './ipc';
import type { Logger } from './logger';
import { showNotification } from './notify';
import { createStateStore } from './persistence';
import { createPetPacks } from './pets/pack-loader';
import { scheduleScreenshot } from './screenshot';
import { startDaemon } from './start-daemon';
import { resolveResources } from './system/resources';
import { createSystemSync } from './system-sync';
import { createTray, type PetTray } from './tray';
import { createPetWindow, type PetWindow } from './window/pet-window';

export type Runtime = { wake(): void; shutdown(): void };

export function startRuntime(logger: Logger): Runtime {
  const paths = dataPaths();
  const resources = resolveResources({
    isPackaged: app.isPackaged,
    resourcesPath: process.resourcesPath,
    mainDir: __dirname,
  });
  const store = createStateStore(paths.state, { logger });
  const sync = createSystemSync(paths.launch, resources.root, logger);
  let petWindow: PetWindow | null = null;
  let tray: PetTray | null = null;
  let quitting = false;
  const quit = (): void => app.quit();
  // A deliberate Quit stays quit: the hook must not reopen the app until the user starts it
  // again. The saved setting is untouched, so the next start restores launch.json.
  const quitByUser = (): void => {
    const settings = controller.getSettings();
    sync({ ...settings, autoStart: false }, settings);
    quit();
  };

  const controller: Controller = createController(
    {
      brain,
      packs: createPetPacks({ builtInDir: resources.petsDir, userDir: paths.pets, logger }),
      baseLines: linePoolsSchema.parse(en),
      logger,
      save: (snapshot) => store.scheduleSave(snapshot),
      host: {
        view: (view) => petWindow?.send(IPC.view, view),
        pet: (pet) => {
          if (pet.assets) petWindow?.send(IPC.pet, pet.assets);
          petWindow?.apply();
          tray?.refresh();
        },
        settings: (next, previous) => {
          petWindow?.apply();
          tray?.refresh();
          sync(next, previous);
        },
        notify: (effect) => showNotification(effect, wake, logger),
        quit: () => void setTimeout(quitByUser, MAIN.quitDelayMs),
      },
    },
    store.load(),
  );
  const wake = (): void => void controller.handleCommand({ cmd: 'wake' });

  petWindow = createPetWindow({
    page: {
      preload: resources.preload,
      indexHtml: resources.indexHtml,
      devUrl: app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL'],
    },
    logger,
    getSettings: () => controller.getSettings(),
    getPetSize: () => {
      const manifest = controller.getPet().assets?.manifest;
      if (!manifest) return null;
      const scale = manifest.scale * controller.getSettings().scale;
      return { width: manifest.frame.width * scale, height: manifest.frame.height * scale };
    },
    onMoved: (windowPosition, windowCorner) =>
      controller.updateSettings(
        windowCorner ? { windowPosition, windowCorner, anchor: 'free' } : { windowPosition },
      ),
    onDragEnd: () => controller.handleInteraction('drag_end'),
    isQuitting: () => quitting,
  });
  registerIpc(controller, petWindow, logger);
  // Windows ends the session without the usual quit events.
  petWindow.browserWindow.on('session-end', () => shutdown());

  tray = createTray(
    resources.trayIcon,
    () => ({ settings: controller.getSettings(), pets: controller.listPets() }),
    {
      run: (command) => {
        controller.handleCommand(command);
        // Clicking the current choice unticks it natively without changing any setting.
        tray?.refresh();
      },
      showSessions: () => {
        wake();
        petWindow?.send(IPC.openPanel);
      },
      openDataFolder: () => {
        shell
          .openPath(paths.root)
          .then((problem) => problem && logger.error('cannot open the data folder', problem))
          .catch((error: unknown) => logger.error('cannot open the data folder', error));
      },
      quit: quitByUser,
    },
    logger,
  );

  sync(controller.getSettings(), null);
  const stopDaemon = startDaemon(paths.daemon, controller, logger);
  controller.start();
  store.scheduleSave(controller.snapshot);

  scheduleScreenshot({
    env: process.env,
    capture: async () => {
      const window = petWindow!.browserWindow;
      if (!window.isVisible()) window.showInactive();
      return (await window.webContents.capturePage()).toPNG();
    },
    quit,
    logger,
  });
  logger.info('started', { version: APP_VERSION, platform: process.platform });

  function shutdown(): void {
    if (quitting) return;
    quitting = true;
    controller.stop();
    petWindow?.endDrag();
    store.scheduleSave(controller.snapshot);
    store.flush();
    stopDaemon();
    tray?.destroy();
    logger.info('stopped');
  }

  return { wake, shutdown };
}
