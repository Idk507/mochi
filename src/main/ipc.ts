// Wires the renderer's messages to the controller and the window.
import { ipcMain, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import * as z from 'zod/mini';
import { IPC } from '../core/ipc';
import { commandSchema, type CommandResponse, type PetSummary } from '../core/protocol';
import type { Controller } from './controller';
import { bubbleIdSchema, hitRegionsSchema, interactSchema, isTrustedSender } from './ipc-validate';
import type { Logger } from './logger';
import type { PetWindow } from './window/pet-window';

export function registerIpc(
  controller: Controller,
  petWindow: PetWindow,
  logger: Logger,
  toggleChat: () => void,
): void {
  const trusted = (event: IpcMainEvent | IpcMainInvokeEvent): boolean => {
    const window = petWindow.browserWindow;
    return isTrustedSender(event, window.isDestroyed() ? null : window.webContents);
  };

  const on = <T>(channel: string, schema: z.ZodMiniType<T>, handle: (value: T) => void): void => {
    ipcMain.on(channel, (event, payload: unknown) => {
      const parsed = schema.safeParse(payload);
      if (!trusted(event) || !parsed.success) {
        logger.warn('rejected IPC message', { channel });
        return;
      }
      try {
        handle(parsed.data);
      } catch (error) {
        logger.error(`IPC ${channel} failed`, error);
      }
    });
  };
  const nothing = z.optional(z.undefined());

  on(IPC.ready, nothing, () => {
    petWindow.sendLayout();
    controller.refresh();
  });
  on(IPC.panelOpen, z.boolean(), (open) => petWindow.setPanelOpen(open));
  on(IPC.interact, interactSchema, (value) => controller.handleInteraction(value));
  on(IPC.dragStart, nothing, () => {
    if (petWindow.startDrag()) controller.handleInteraction('drag_start');
  });
  // The window reports the end of the drag, so the timeout path is covered too.
  on(IPC.dragEnd, nothing, () => petWindow.endDrag());
  on(IPC.hitRegions, hitRegionsSchema, (regions) => petWindow.setHitRegions(regions));
  on(IPC.dismissBubble, bubbleIdSchema, (id) => controller.dismissBubble(id));
  on(IPC.toggleChat, nothing, toggleChat);

  ipcMain.handle(IPC.command, (event, payload: unknown): CommandResponse => {
    const parsed = commandSchema.safeParse(payload);
    if (!trusted(event) || !parsed.success) return { ok: false, message: 'Invalid command.' };
    return controller.handleCommand(parsed.data);
  });
  ipcMain.handle(IPC.listPets, (event): PetSummary[] =>
    trusted(event) ? controller.listPets() : [],
  );
}
