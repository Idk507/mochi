// Renderer entry: wires the main process's state to the pet, bubble, chip and panel.
import type { MochiApi } from '../core/ipc';
import { createBubble } from './ui/bubble';
import { cuesFor } from './logic/cues';
import { createChip } from './ui/chip';
import { createCompanion } from './ui/companion';
import { byId } from './ui/dom';
import { createEffects } from './ui/effects';
import { createRegionReporter } from './ui/hitRegions';
import { attachInput } from './ui/input';
import { createPanel } from './ui/panel';
import { createPet } from './ui/pet';
import { createSounds } from './ui/sounds';

function start(api: MochiApi): void {
  const stack = byId('stack');
  const badge = byId('waiting-badge');
  let changed = (): void => {};
  const pet = createPet(() => changed());
  const bubble = createBubble(
    (id) => api.dismissBubble(id),
    () => changed(),
  );
  const panel = createPanel(api, pet.button, () => changed());
  const chip = createChip(() => panel.toggle());
  const chatButton = byId('chat-button');
  chatButton.addEventListener('click', () => api.toggleChat());
  const companion = createCompanion(api, () => changed());
  const regions = createRegionReporter(api, {
    elements: [
      bubble.element,
      chip.element,
      chip.countBadge,
      badge,
      chatButton,
      companion.peek,
      panel.element,
    ],
    petBox: () => pet.hitBox(),
    isModal: () => panel.isOpen(),
  });
  changed = () => regions.schedule();

  attachInput(api, {
    pet: pet.button,
    inside: [panel.element, pet.button, chip.element],
    openPanel: panel.open,
    closePanel: panel.close,
    togglePanel: panel.toggle,
    setDragging: (dragging) => pet.setDragging(dragging),
  });

  api.onPet((assets) => {
    companion.setPet(assets);
    pet
      .setAssets(assets)
      .then(() => {
        panel.setPetName(pet.name());
        regions.schedule();
      })
      .catch((error: unknown) => console.error('Mochi could not load the pet', error));
  });
  const effects = createEffects();
  const sounds = createSounds();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previous: Parameters<typeof cuesFor>[0] = null;
  api.onView((view) => {
    const cues = cuesFor(previous, view, Date.now(), calm.matches);
    previous = view;
    cues.effects.forEach(effects.play);
    cues.sounds.forEach(sounds.play);
    stack.style.opacity = String(view.opacity);
    companion.update(view);
    if (view.tucked) panel.close();
    pet.setView(view);
    bubble.update(view);
    chip.update(view);
    panel.update(view);
    regions.schedule();
  });
  api.onOpenPanel(panel.open);
  api.onLayout((corner) => {
    const [vertical, horizontal] = corner.split('-');
    document.body.dataset.y = vertical;
    document.body.dataset.x = horizontal;
    regions.schedule();
  });
  regions.schedule();
  api.ready();
}

const api = (window as Window & { mochi?: MochiApi }).mochi;
if (api) start(api);
else byId('offline').hidden = false;
