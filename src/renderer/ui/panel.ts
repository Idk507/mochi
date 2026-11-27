// The panel: opening, closing, and handing the view to its sections.
import type { MochiApi } from '../../core/ipc';
import type { Command } from '../../core/protocol';
import type { PetViewState } from '../../core/types';
import { RENDER } from '../logic/timings';
import { byId, setText } from './dom';
import { createPanelControls } from './panelControls';
import { createPanelPets } from './panelPets';
import { createPanelStatus } from './panelStatus';

export function createPanel(api: MochiApi, opener: HTMLElement, onChange: () => void) {
  const root = byId('panel');
  const message = byId('panel-message');
  const title = byId('panel-title');
  const close = byId<HTMLButtonElement>('panel-close');
  const status = createPanelStatus();
  let view: PetViewState | null = null;
  let clock: ReturnType<typeof setInterval> | undefined;

  async function send(command: Command): Promise<boolean> {
    try {
      const reply = await api.command(command);
      setText(message, reply.ok ? '' : reply.message);
      return reply.ok;
    } catch {
      setText(message, 'Mochi did not answer. Please try again.');
      return false;
    }
  }

  const controls = createPanelControls(send);
  const pets = createPanelPets(api, send);

  function render(): void {
    if (!view || root.hidden) return;
    status.update(view);
    controls.update(view);
    pets.setCurrent(view.petId);
  }

  function setOpen(open: boolean): void {
    if (open === !root.hidden) return;
    const hadFocus = root.contains(document.activeElement);
    root.hidden = !open;
    document.body.classList.toggle('panel-open', open);
    opener.setAttribute('aria-expanded', String(open));
    api.setPanelOpen(open);
    clearInterval(clock);
    if (open) {
      setText(message, '');
      render();
      void pets.refresh().then(onChange);
      clock = setInterval(() => {
        if (view && !document.hidden) status.tick(view);
      }, RENDER.panelClockMs);
      close.focus({ preventScroll: true });
    } else if (hadFocus) {
      opener.focus({ preventScroll: true });
    }
    onChange();
  }

  close.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  return {
    element: root,
    isOpen: (): boolean => !root.hidden,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(root.hidden),
    setPetName: (name: string) => setText(title, name),
    update(next: PetViewState): void {
      view = next;
      render();
    },
  };
}
