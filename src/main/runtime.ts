// Builds the running app: controller, window, tray and daemon.
import { app, globalShortcut, shell } from 'electron';
import * as brain from '../core/brain';
import { APP_VERSION } from '../core/config';
import { IPC, type PetAssets } from '../core/ipc';
import type { PetViewState } from '../core/types';
import en from '../core/lines/en.json';
import { linePoolsSchema } from '../core/lines';
import { dataPaths } from '../shared/paths';
import { createChatWindow } from './chat-window';
import { createChatController } from './claude/chat-controller';
import { findClaude } from './claude/locate';
import { createSessionOpener } from './claude/open-session';
import { runTurn } from './claude/runner';
import { checkClaude, installPlugin } from './claude/setup';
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
  let openChat = (): void => {};
  let toggleChat = (): void => {};
  let followPet = (): void => {};
  let chatView: ((view: PetViewState) => void) | null = null;
  let chatPet: ((pet: PetAssets) => void) | null = null;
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
        view: (view) => {
          petWindow?.send(IPC.view, view);
          chatView?.(view);
        },
        pet: (pet) => {
          if (pet.assets) {
            petWindow?.send(IPC.pet, pet.assets);
            chatPet?.(pet.assets);
          }
          petWindow?.apply();
          tray?.refresh();
        },
        settings: (next, previous) => {
          petWindow?.apply();
          tray?.refresh();
          sync(next, previous);
          followPet();
        },
        notify: (effect) => showNotification(effect, wake, logger),
        openChat: () => openChat(),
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
    onBoundsChange: () => followPet(),
  });
  registerIpc(controller, petWindow, logger, () => toggleChat());

  const dev = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL'];
  const chatWindow = createChatWindow({
    page: {
      preload: resources.chatPreload,
      indexHtml: resources.chatHtml,
      devUrl: dev && new URL('chat.html', `${dev}/`).toString(),
    },
    logger,
    controller: () => chat,
    getSettings: () => controller.getSettings(),
    updateSettings: (patch) => controller.updateSettings(patch),
    place: () => {
      if (!petWindow || petWindow.browserWindow.isDestroyed()) return null;
      const manifest = controller.getPet().assets?.manifest;
      const scale = (manifest?.scale ?? 2) * controller.getSettings().scale;
      const frame = manifest?.frame ?? { width: 64, height: 64 };
      // A tucked pet is a small button in the same corner.
      const pet = controller.getSettings().visible
        ? { width: frame.width * scale, height: frame.height * scale }
        : { width: 56, height: 56 };
      const window = petWindow.browserWindow.getBounds();
      return { window, corner: petWindow.corner(), pet };
    },
    current: () => ({ view: controller.view(), pet: controller.getPet().assets ?? null }),
    badge: (badge) => petWindow?.send(IPC.chatBadge, badge),
  });
  const chat = createChatController({
    runner: runTurn,
    open: createSessionOpener({
      platform: process.platform,
      arch: process.arch,
      env: process.env,
    }),
    approveHook: resources.approveHook,
    platform: process.platform,
    check: () => checkClaude(findClaude()),
    install: (claude) => installPlugin(claude, resources.pluginRoot),
    getSettings: () => controller.getSettings(),
    changed: (state) => chatWindow.update(state),
    pet: {
      view: () => controller.view(),
      command: (command) => controller.handleCommand(command),
      interact: (interaction) => controller.handleInteraction(interaction),
    },
    attention: () => chatWindow.open(),
  });
  openChat = () => chatWindow.open();
  toggleChat = () => chatWindow.toggle();
  followPet = () => chatWindow.follow();
  chatView = (view) => chatWindow.view(view);
  chatPet = (assets) => chatWindow.pet(assets);
  // The first time, open the chat so a new user sees what to set up.
  if (!controller.getSettings().welcomed) {
    controller.updateSettings({ welcomed: true });
    petWindow.browserWindow.once('ready-to-show', () => openChat());
  }
  // Summon the assistant from anywhere.
  if (!globalShortcut.register('CommandOrControl+Shift+M', () => toggleChat())) {
    logger.warn('the chat shortcut is already taken');
  }
  // Brings Mochi back (or tucks it away) from anywhere.
  if (
    !globalShortcut.register('CommandOrControl+Shift+H', () => {
      void controller.handleCommand({ cmd: 'toggle' });
    })
  ) {
    logger.warn('the show-or-hide shortcut is already taken');
  }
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
      openChat: () => openChat(),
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
  const stopDaemon = startDaemon(paths.daemon, controller, logger, {}, (request) =>
    chat.requestApproval(request),
  );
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
    chat.dispose();
    chatWindow.destroy();
    globalShortcut.unregisterAll();
    stopDaemon();
    tray?.destroy();
    logger.info('stopped');
  }

  return { wake, shutdown };
}
