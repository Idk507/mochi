// Panel: quiet / focus / notification toggles, size and opacity sliders, hide button.
import type { Command } from '../../core/protocol';
import type { PetViewState } from '../../core/types';
import {
  flagCommand,
  hideCommand,
  modeCommand,
  notificationsCommand,
  OPACITY_RANGE,
  outfitCommand,
  rangeCommand,
  SIZE_RANGE,
  timerCommand,
} from '../logic/commands';
import { byId, setText } from './dom';

export function createPanelControls(send: (command: Command) => Promise<boolean>) {
  const quiet = byId<HTMLButtonElement>('toggle-quiet');
  const focus = byId<HTMLButtonElement>('toggle-focus');
  const notifyOn = byId<HTMLButtonElement>('notify-on');
  const notifyOff = byId<HTMLButtonElement>('notify-off');
  let view: PetViewState | null = null;

  for (const [button, mode] of [
    [quiet, 'quiet'],
    [focus, 'focus'],
  ] as const) {
    button.addEventListener('click', () => {
      if (view) void send(modeCommand(mode, view[mode]));
    });
  }
  for (const [button, enabled] of [
    [notifyOn, true],
    [notifyOff, false],
  ] as const) {
    button.addEventListener('click', () => void send(notificationsCommand(enabled)));
  }
  byId('hide-pet').addEventListener('click', () => void send(hideCommand));

  const sounds = byId<HTMLButtonElement>('toggle-sounds');
  const effects = byId<HTMLButtonElement>('toggle-effects');
  for (const [button, key] of [
    [sounds, 'sounds'],
    [effects, 'effects'],
  ] as const) {
    button.addEventListener('click', () => {
      if (view) void send(flagCommand(key, !view[key]));
    });
  }
  const timer = byId<HTMLButtonElement>('toggle-timer');
  timer.addEventListener('click', () => {
    if (view) void send(timerCommand(view.timer !== null));
  });
  const outfit = byId<HTMLSelectElement>('outfit');
  outfit.addEventListener('change', () => void send(outfitCommand(outfit.value)));
  let listed = '';

  /** Rebuilt only when something unlocks, so an open list is not reset under the cursor. */
  function showWardrobe(next: PetViewState): void {
    const key = next.wardrobe.map((item) => `${item.id}:${item.unlocked}`).join();
    if (key !== listed) {
      listed = key;
      const option = (value: string, label: string, disabled = false) =>
        Object.assign(document.createElement('option'), { value, textContent: label, disabled });
      outfit.replaceChildren(
        option('auto', 'Surprise me (seasonal)'),
        option('none', 'Nothing'),
        ...next.wardrobe.map((item) =>
          option(
            item.id,
            item.unlocked ? item.name : `${item.name} (locked: ${item.hint})`,
            !item.unlocked,
          ),
        ),
      );
    }
    outfit.value = next.outfitChoice;
  }

  function slider(id: string, key: 'scale' | 'opacity') {
    const input = byId<HTMLInputElement>(id);
    const output = byId(`${id}-value`);
    const range = key === 'scale' ? SIZE_RANGE : OPACITY_RANGE;
    Object.assign(input, { min: String(range.min), max: String(range.max) });
    input.step = String(range.step);
    const label = () => setText(output, `${Math.round(Number(input.value) * 100)}%`);
    let held = false;
    input.addEventListener('pointerdown', () => (held = true));
    input.addEventListener('pointerup', () => (held = false));
    input.addEventListener('pointercancel', () => (held = false));
    input.addEventListener('input', label);
    // Sent on release: resizing the window mid-drag would move the slider under the cursor.
    input.addEventListener('change', () => void send(rangeCommand(key, Number(input.value))));
    return (value: number) => {
      if (held) return;
      input.value = String(value);
      label();
    };
  }

  const setSize = slider('size', 'scale');
  const setOpacity = slider('opacity', 'opacity');

  return {
    update(next: PetViewState): void {
      view = next;
      quiet.setAttribute('aria-pressed', String(next.quiet));
      focus.setAttribute('aria-pressed', String(next.focus));
      notifyOn.setAttribute('aria-pressed', String(next.osNotifications));
      notifyOff.setAttribute('aria-pressed', String(!next.osNotifications));
      sounds.setAttribute('aria-pressed', String(next.sounds));
      effects.setAttribute('aria-pressed', String(next.effects));
      timer.setAttribute('aria-pressed', String(next.timer !== null));
      setText(timer, next.timer ? 'Stop focus timer' : 'Start 25 min focus');
      showWardrobe(next);
      setSize(next.scale);
      setOpacity(next.opacity);
    },
  };
}
