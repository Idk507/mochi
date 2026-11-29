// The header arrow: opens one Claude Code session, or asks which when there are several.
import type { ChatApi, ChatState } from '../../core/chat';
import type { PetViewState } from '../../core/types';
import { sessionChoices } from '../logic/chatView';
import { byId } from '../ui/dom';

export function createSessionMenu(api: ChatApi) {
  const arrow = byId<HTMLButtonElement>('open-session');
  const menu = byId('session-menu');
  let chat: ChatState | null = null;
  let view: PetViewState | null = null;

  const close = (): boolean => {
    if (menu.hidden) return false;
    menu.hidden = true;
    arrow.setAttribute('aria-expanded', 'false');
    return true;
  };

  arrow.addEventListener('click', () => {
    if (close()) return;
    const choices = sessionChoices(chat, view);
    // Nothing to choose between: let the app open it, or explain what is missing.
    if (choices.length < 2) return api.openSession(choices[0]?.target ?? 'chat');
    menu.replaceChildren(
      ...choices.map(({ target, label }) => {
        const item = Object.assign(document.createElement('button'), {
          type: 'button',
          textContent: label,
        });
        item.setAttribute('role', 'menuitem');
        item.addEventListener('click', () => {
          close();
          api.openSession(target);
        });
        return item;
      }),
    );
    menu.hidden = false;
    arrow.setAttribute('aria-expanded', 'true');
    menu.querySelector('button')?.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    const node = event.target as Node;
    if (!menu.contains(node) && !arrow.contains(node)) close();
  });
  document.addEventListener('visibilitychange', () => void (document.hidden && close()));

  return {
    close,
    update(next: ChatState): void {
      chat = next;
    },
    view(next: PetViewState): void {
      view = next;
    },
  };
}
