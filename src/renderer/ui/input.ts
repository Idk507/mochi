// Mouse and keyboard input on the pet, plus outside clicks for the panel.
import type { MochiApi } from '../../core/ipc';
import { createGesture } from '../logic/gesture';
import { RENDER } from '../logic/timings';

export type InputTargets = {
  pet: HTMLElement;
  /** Clicks inside these never count as "outside the panel". */
  inside: HTMLElement[];
  openPanel(): void;
  closePanel(): void;
  togglePanel(): void;
  setDragging(dragging: boolean): void;
};

export function attachInput(api: MochiApi, targets: InputTargets): void {
  const { pet } = targets;
  let hoveredAt = 0;

  const click = () => {
    api.interact('click');
    targets.togglePanel();
  };
  const gesture = createGesture({
    click,
    doubleClick: () => api.interact('pet'),
    dragStart: () => {
      targets.setDragging(true);
      api.dragStart();
    },
    dragEnd: () => {
      targets.setDragging(false);
      api.dragEnd();
    },
  });

  pet.addEventListener('pointerenter', () => {
    const now = Date.now();
    if (now - hoveredAt < RENDER.hoverThrottleMs) return;
    hoveredAt = now;
    api.interact('hover');
  });
  pet.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    pet.setPointerCapture(event.pointerId);
    // Screen coordinates stay meaningful while the window itself moves.
    gesture.down(event.screenX, event.screenY);
  });
  pet.addEventListener('pointermove', (event) => gesture.move(event.screenX, event.screenY));
  pet.addEventListener('pointerup', (event) => {
    if (event.button === 0) gesture.up();
  });
  pet.addEventListener('pointercancel', () => gesture.cancel());
  pet.addEventListener('lostpointercapture', () => gesture.cancel());
  // Mouse clicks are handled above; `detail` is 0 only for keyboard activation.
  pet.addEventListener('click', (event) => {
    if (event.detail === 0) click();
  });
  pet.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'p' && !event.repeat) api.interact('pet');
  });
  document.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    gesture.cancel();
    targets.openPanel();
  });
  document.addEventListener('pointerdown', (event) => {
    const node = event.target as Node;
    if (event.button !== 0 || targets.inside.some((element) => element.contains(node))) return;
    targets.closePanel();
  });
  window.addEventListener('blur', () => {
    gesture.cancel();
    targets.closePanel();
  });
  // Tucking the pet away may not blur the window (never on Linux), so close here too.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    gesture.cancel();
    targets.closePanel();
  });
}
