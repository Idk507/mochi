// Panel: quiet / focus / notification toggles, size and opacity sliders, hide button.
import type { Command } from '../../core/protocol';
import type { PetViewState } from '../../core/types';
import {
  hideCommand,
  modeCommand,
  notificationsCommand,
  OPACITY_RANGE,
  rangeCommand,
  SIZE_RANGE,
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
      setSize(next.scale);
      setOpacity(next.opacity);
    },
  };
}
