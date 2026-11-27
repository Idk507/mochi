// Renderer entry: wires the main process's state to the pet, bubble, chip and panel.
import type { MochiApi } from '../core/ipc';
import { createBubble } from './ui/bubble';
import { createChip } from './ui/chip';
import { byId } from './ui/dom';
import { createRegionReporter } from './ui/hitRegions';
import { attachInput } from './ui/input';
import { createPanel } from './ui/panel';
import { createPet } from './ui/pet';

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
  const regions = createRegionReporter(api, {
    elements: [bubble.element, chip.element, chip.countBadge, badge, panel.element],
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
    pet
      .setAssets(assets)
      .then(() => {
        panel.setPetName(pet.name());
        regions.schedule();
      })
      .catch((error: unknown) => console.error('Mochi could not load the pet', error));
  });
  api.onView((view) => {
    stack.style.opacity = String(view.opacity);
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
