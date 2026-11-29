// Sandboxed preload: the only bridge between the renderer and the main process.
import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type ChatBadge, type MochiApi, type PetAssets } from '../core/ipc';
import type { CommandResponse, PetSummary } from '../core/protocol';
import type { Corner } from '../core/settings';
import type { PetViewState } from '../core/types';

const api: MochiApi = {
  ready: () => ipcRenderer.send(IPC.ready),
  onView: (listener) => {
    ipcRenderer.on(IPC.view, (_event, view: PetViewState) => listener(view));
  },
  onPet: (listener) => {
    ipcRenderer.on(IPC.pet, (_event, pet: PetAssets) => listener(pet));
  },
  onOpenPanel: (listener) => {
    ipcRenderer.on(IPC.openPanel, () => listener());
  },
  onLayout: (listener) => {
    ipcRenderer.on(IPC.layout, (_event, corner: Corner) => listener(corner));
  },
  setPanelOpen: (open) => ipcRenderer.send(IPC.panelOpen, open),
  toggleChat: () => ipcRenderer.send(IPC.toggleChat),
  onChatBadge: (listener) => {
    ipcRenderer.on(IPC.chatBadge, (_event, badge: ChatBadge) => listener(badge));
  },
  interact: (interaction) => ipcRenderer.send(IPC.interact, interaction),
  dragStart: () => ipcRenderer.send(IPC.dragStart),
  dragEnd: () => ipcRenderer.send(IPC.dragEnd),
  setHitRegions: (regions) => ipcRenderer.send(IPC.hitRegions, regions),
  dismissBubble: (id) => ipcRenderer.send(IPC.dismissBubble, id),
  command: (command) => ipcRenderer.invoke(IPC.command, command) as Promise<CommandResponse>,
  listPets: () => ipcRenderer.invoke(IPC.listPets) as Promise<PetSummary[]>,
};

contextBridge.exposeInMainWorld('mochi', api);
