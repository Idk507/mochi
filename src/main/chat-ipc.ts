// What the chat page may ask the main process to do. Every message is checked.
import { BrowserWindow, clipboard, dialog, ipcMain, shell } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import * as z from 'zod/mini';
import { CHAT_IPC, CHAT_MODELS, CHAT_MODES, INSTALL_GUIDE, type ChatState } from '../core/chat';
import type { Settings } from '../core/settings';
import { MAX_PROMPT, type ChatController } from './claude/chat-controller';
import { isTrustedSender } from './ipc-validate';
import type { Logger } from './logger';

export type ChatIpcOptions = {
  window(): BrowserWindow | null;
  logger: Logger;
  controller(): ChatController;
  updateSettings(patch: Partial<Settings>): void;
  ready(): void;
  minimize(): void;
  toggleDock(): void;
};

const decision = z.object({ id: z.string().check(z.maxLength(32)), allow: z.boolean() });

export function registerChatIpc(options: ChatIpcOptions): void {
  const { logger, controller, updateSettings } = options;
  const trusted = (event: IpcMainEvent | IpcMainInvokeEvent): boolean =>
    isTrustedSender(event, options.window()?.webContents ?? null);

  const on = <T>(channel: string, schema: z.ZodMiniType<T>, handle: (value: T) => unknown) => {
    ipcMain.on(channel, (event, payload: unknown) => {
      const parsed = schema.safeParse(payload);
      if (!trusted(event) || !parsed.success) {
        logger.warn('rejected chat message', { channel });
        return;
      }
      Promise.resolve()
        .then(() => handle(parsed.data))
        .catch((error: unknown) => logger.error(`${channel} failed`, error));
    });
  };
  const nothing = z.optional(z.undefined());
  /** Saves a setting and redraws the chat with it. */
  const change = (patch: Partial<Settings>): void => {
    updateSettings(patch);
    controller().publish();
  };

  async function pickFolder(): Promise<void> {
    const window = options.window();
    if (!window) return;
    const picked = await dialog.showOpenDialog(window, {
      title: 'Choose the folder Claude may work in',
      properties: ['openDirectory'],
    });
    const folder = picked.filePaths[0];
    if (picked.canceled || !folder) return;
    // Print mode skips Claude Code's own trust prompt, so Mochi asks.
    const answer = await dialog.showMessageBox(window, {
      type: 'warning',
      buttons: ['Cancel', 'I trust this folder'],
      defaultId: 0,
      cancelId: 0,
      message: 'Do you trust this folder?',
      detail: `${folder}\n\nClaude Code will use this folder's own settings and hooks, which can run commands.`,
    });
    if (answer.response !== 1) return;
    updateSettings({ chatFolder: folder });
    controller().reset();
  }

  ipcMain.handle(CHAT_IPC.state, (event): ChatState | null =>
    trusted(event) ? controller().state() : null,
  );
  const text = z.string().check(z.maxLength(MAX_PROMPT));
  const flag = z.boolean();
  on(CHAT_IPC.ready, nothing, options.ready);
  on(CHAT_IPC.send, text, (value) => controller().send(value));
  on(CHAT_IPC.stop, nothing, () => controller().stop());
  on(CHAT_IPC.reset, nothing, () => controller().reset());
  on(CHAT_IPC.decide, decision, ({ id, allow }) => controller().decide(id, allow));
  on(CHAT_IPC.pickFolder, nothing, pickFolder);
  on(CHAT_IPC.setModel, z.enum(CHAT_MODELS), (chatModel) => change({ chatModel }));
  on(CHAT_IPC.setMode, z.enum(CHAT_MODES), (chatMode) => change({ chatMode }));
  on(CHAT_IPC.setVoice, flag, (chatVoice) => change({ chatVoice }));
  on(CHAT_IPC.startAtLogin, flag, (launchAtLogin) => change({ launchAtLogin }));
  on(CHAT_IPC.recheck, nothing, () => controller().recheck());
  on(CHAT_IPC.installPlugin, nothing, () => controller().installPlugin());
  on(CHAT_IPC.copySignIn, nothing, () => {
    const command = controller().state().signInCommand;
    if (command) clipboard.writeText(command);
  });
  on(CHAT_IPC.copyResume, nothing, () => {
    const command = controller().resumeCommand();
    if (command) clipboard.writeText(command);
  });
  on(CHAT_IPC.openGuide, nothing, () => shell.openExternal(INSTALL_GUIDE));
  on(CHAT_IPC.openSession, z.string().check(z.maxLength(128)), (target) => {
    const result = controller().openSession(target);
    if (result?.copy) clipboard.writeText(result.copy);
  });
  on(CHAT_IPC.minimize, nothing, options.minimize);
  on(CHAT_IPC.toggleDock, nothing, options.toggleDock);
}
