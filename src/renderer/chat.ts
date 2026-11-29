// Chat window entry: wires the main process's state to the header, messages and composer.
import type { ChatApi, ChatMode, ChatModel, ChatState } from '../core/chat';
import { createHeader } from './chat/header';
import { createMessages } from './chat/messages';
import { createSessionMenu } from './chat/sessionMenu';
import { createSetup } from './chat/setup';
import { createVoice } from './chat/voice';
import { folderLabel } from './logic/chatView';
import { byId, setText } from './ui/dom';

function start(api: ChatApi): void {
  const prompt = byId<HTMLTextAreaElement>('prompt');
  const form = byId<HTMLFormElement>('composer');
  const model = byId<HTMLSelectElement>('model');
  const modes = { manual: byId('mode-ask'), plan: byId('mode-plan') } as const;
  const presets = [...document.querySelectorAll<HTMLButtonElement>('[data-prompt]')];
  const header = createHeader();
  const messages = createMessages(api);
  const setup = createSetup(api);
  const voice = createVoice();
  const sessionMenu = createSessionMenu(api);
  let state: ChatState | null = null;

  const submit = (text: string): boolean => {
    if (!state || state.busy || !text.trim()) return false;
    voice.stop();
    api.send(text);
    return true;
  };
  const grow = (): void => {
    prompt.style.height = 'auto';
    prompt.style.height = `${Math.min(prompt.scrollHeight, 120)}px`;
  };

  function render(next: ChatState): void {
    state = next;
    setText(byId('folder'), folderLabel(next.folder));
    byId('folder').title = next.folder || 'Choose the folder Claude works in';
    model.value = next.model;
    for (const [mode, button] of Object.entries(modes)) {
      button.setAttribute('aria-pressed', String(next.mode === mode));
    }
    byId('send').hidden = next.busy;
    byId('stop').hidden = !next.busy;
    byId('continue').hidden = !next.canContinue;
    byId('voice').setAttribute('aria-pressed', String(next.voice));
    for (const button of presets) button.disabled = next.busy;
    header.update(next);
    messages.update(next);
    setup.update(next);
    voice.update(next);
    sessionMenu.update(next);
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!submit(prompt.value)) return;
    prompt.value = '';
    grow();
  });
  prompt.addEventListener('input', grow);
  prompt.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  document.addEventListener('keydown', (event) => {
    // Escape closes the menu first, and only then the chat.
    if (event.key === 'Escape' && !sessionMenu.close()) api.minimize();
  });
  for (const button of presets) {
    button.addEventListener('click', () => void submit(button.dataset['prompt'] ?? ''));
  }
  byId('stop').addEventListener('click', () => api.stop());
  byId('reset').addEventListener('click', () => {
    voice.stop();
    api.reset();
  });
  byId('minimize').addEventListener('click', () => api.minimize());
  byId('pop').addEventListener('click', () => api.toggleDock());
  byId('folder').addEventListener('click', () => api.pickFolder());
  byId('voice').addEventListener('click', () => {
    voice.stop();
    if (state) api.setVoice(!state.voice);
  });
  byId('continue').addEventListener('click', () => {
    api.copyResume();
    setText(byId('foot-note'), 'Copied. Paste it into a terminal.');
  });
  model.addEventListener('change', () => api.setModel(model.value as ChatModel));
  for (const [mode, button] of Object.entries(modes)) {
    button.addEventListener('click', () => api.setMode(mode as ChatMode));
  }

  api.onDock(({ docked, side }) => {
    document.body.dataset['docked'] = String(docked);
    document.body.dataset['side'] = side;
    byId('pop').title = docked ? 'Pop out' : 'Attach to the pet';
  });
  // Replays the pop animation each time the chat comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return voice.stop();
    const card = byId('card');
    card.classList.remove('pop');
    void card.offsetWidth;
    card.classList.add('pop');
    prompt.focus();
  });
  api.onPet(header.setPet);
  api.onView((view) => {
    header.view(view);
    messages.view(view);
    sessionMenu.view(view);
  });
  api.onUpdate(render);
  void api.state().then(render);
  api.ready();
  prompt.focus();
}

const api = (window as Window & { mochiChat?: ChatApi }).mochiChat;
if (api) start(api);
