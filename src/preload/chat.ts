// Sandboxed preload for the chat window.
import { contextBridge, ipcRenderer } from 'electron';
import { CHAT_IPC, type ChatApi, type ChatState } from '../core/chat';

const listen =
  <T>(channel: string) =>
  (listener: (value: T) => void): void => {
    ipcRenderer.on(channel, (_event, value: T) => listener(value));
  };
const send =
  <T>(channel: string) =>
  (value?: T): void =>
    ipcRenderer.send(channel, value);

const api: ChatApi = {
  state: () => ipcRenderer.invoke(CHAT_IPC.state) as Promise<ChatState>,
  ready: send(CHAT_IPC.ready),
  onUpdate: listen(CHAT_IPC.update),
  onDock: listen(CHAT_IPC.dock),
  onView: listen(CHAT_IPC.view),
  onPet: listen(CHAT_IPC.pet),
  send: send(CHAT_IPC.send),
  stop: send(CHAT_IPC.stop),
  reset: send(CHAT_IPC.reset),
  decide: (id, allow) => ipcRenderer.send(CHAT_IPC.decide, { id, allow }),
  pickFolder: send(CHAT_IPC.pickFolder),
  setModel: send(CHAT_IPC.setModel),
  setMode: send(CHAT_IPC.setMode),
  setVoice: send(CHAT_IPC.setVoice),
  recheck: send(CHAT_IPC.recheck),
  installPlugin: send(CHAT_IPC.installPlugin),
  setStartAtLogin: send(CHAT_IPC.startAtLogin),
  copySignIn: send(CHAT_IPC.copySignIn),
  copyResume: send(CHAT_IPC.copyResume),
  openGuide: send(CHAT_IPC.openGuide),
  openSession: send(CHAT_IPC.openSession),
  minimize: send(CHAT_IPC.minimize),
  toggleDock: send(CHAT_IPC.toggleDock),
};

contextBridge.exposeInMainWorld('mochiChat', api);
