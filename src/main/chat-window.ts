// The chat bubble: a frameless window that sits beside the pet, tucks away and pops back.
import { app, BrowserWindow, Menu, screen } from 'electron';
import { CHAT_IPC, type ChatDock, type ChatState } from '../core/chat';
import type { ChatBadge, PetAssets, Rect } from '../core/ipc';
import type { Corner, Settings } from '../core/settings';
import type { PetViewState } from '../core/types';
import { registerChatIpc } from './chat-ipc';
import type { ChatController } from './claude/chat-controller';
import type { Logger } from './logger';
import { lockDown, type PageSource } from './window/create-window';
import { CHAT_SIZE, dockChat, petBox } from './window/dock';
import type { Size } from './window/geometry';

/** Where the pet is right now, for docking beside it. */
export type PetPlace = { window: Rect; corner: Corner; pet: Size };

export type ChatWindowOptions = {
  page: PageSource;
  logger: Logger;
  controller(): ChatController;
  place(): PetPlace | null;
  getSettings(): Settings;
  updateSettings(patch: Partial<Settings>): void;
  /** The pet and its view, sent to a freshly loaded chat. */
  current(): { view: PetViewState; pet: PetAssets | null };
  badge(badge: ChatBadge): void;
};

export function createChatWindow(options: ChatWindowOptions) {
  const { page, logger } = options;
  let window: BrowserWindow | null = null;
  let quitting = false;
  let seen = 0;
  let latest: ChatState | null = null;

  // macOS needs an Edit menu for copy and paste to work in text fields.
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { label: 'Mochi', submenu: [{ role: 'hide' }] },
        { role: 'editMenu' },
      ]),
    );
  }

  const live = (): BrowserWindow | null => (window && !window.isDestroyed() ? window : null);
  const isOpen = (): boolean => live()?.isVisible() ?? false;
  const send = (channel: string, value: unknown): void => live()?.webContents.send(channel, value);

  /** Replies and requests the user has not had on screen yet. */
  const replies = (state: ChatState): number =>
    state.items.filter((item) => item.kind !== 'you' && item.kind !== 'step').length;
  const report = (): void => {
    if (isOpen() && latest) seen = replies(latest);
    const unread = latest ? Math.max(0, replies(latest) - seen) + latest.approvals.length : 0;
    options.badge({
      open: isOpen(),
      docked: options.getSettings().chatDocked,
      unread: isOpen() ? 0 : unread,
      busy: latest?.busy ?? false,
    });
  };

  /** Keeps a docked chat beside the pet. */
  function follow(): void {
    const target = live();
    if (!target) return;
    const docked = options.getSettings().chatDocked;
    const place = options.place();
    let side: ChatDock['side'] = 'left';
    if (docked && place) {
      const pet = petBox(place.window, place.corner, place.pet);
      const area = screen.getDisplayMatching(place.window).workArea;
      const result = dockChat(pet, place.corner, area);
      side = result.side;
      target.setBounds(result.bounds);
    }
    target.setSkipTaskbar(docked);
    send(CHAT_IPC.dock, { docked, side } satisfies ChatDock);
  }

  function create(): BrowserWindow {
    const created = new BrowserWindow({
      ...CHAT_SIZE,
      title: 'Mochi Chat',
      show: false,
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      webPreferences: {
        preload: page.preload,
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        devTools: !app.isPackaged,
      },
    });
    created.setAlwaysOnTop(true, 'screen-saver');
    lockDown(created.webContents, page.devUrl !== undefined);
    created.once('ready-to-show', () => show(created));
    // Closing only tucks it away, so the conversation is still there next time.
    created.on('close', (event) => {
      if (quitting) return;
      event.preventDefault();
      minimize();
    });
    const loading = page.devUrl ? created.loadURL(page.devUrl) : created.loadFile(page.indexHtml);
    loading.catch((error: unknown) => logger.error('could not load the chat page', error));
    return created;
  }

  function show(target: BrowserWindow): void {
    follow();
    target.show();
    target.focus();
    report();
  }

  function open(): void {
    const existing = live();
    if (!existing) window = create();
    else show(existing);
    options
      .controller()
      .recheck()
      .catch((error: unknown) => logger.error('could not check Claude Code', error));
  }

  function minimize(): void {
    live()?.hide();
    report();
  }

  registerChatIpc({
    window: live,
    logger,
    controller: options.controller,
    updateSettings: options.updateSettings,
    ready: () => {
      const { view, pet } = options.current();
      if (pet) send(CHAT_IPC.pet, pet);
      send(CHAT_IPC.view, view);
      follow();
    },
    minimize,
    toggleDock: () => {
      options.updateSettings({ chatDocked: !options.getSettings().chatDocked });
      follow();
      report();
    },
  });

  return {
    open,
    minimize,
    follow,
    /** The chat icon: one click opens it, the next tucks it away. */
    toggle: (): void => (isOpen() ? minimize() : open()),
    update(state: ChatState): void {
      latest = state;
      send(CHAT_IPC.update, state);
      report();
    },
    view: (view: PetViewState): void => send(CHAT_IPC.view, view),
    pet: (pet: PetAssets): void => send(CHAT_IPC.pet, pet),
    destroy(): void {
      quitting = true;
      live()?.destroy();
    },
  };
}
