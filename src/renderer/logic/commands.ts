// Commands the panel sends to the main process.
import type { Command } from '../../core/protocol';

export const SIZE_RANGE = { min: 0.5, max: 2, step: 0.25 } as const;
export const OPACITY_RANGE = { min: 0.2, max: 1, step: 0.1 } as const;

const onOff = (value: boolean): string => (value ? 'on' : 'off');

export function modeCommand(mode: 'quiet' | 'focus', current: boolean): Command {
  return { cmd: mode, arg: onOff(!current) };
}

export function notificationsCommand(enabled: boolean): Command {
  return { cmd: 'set', arg: `osNotifications=${onOff(enabled)}` };
}

export function rangeCommand(key: 'scale' | 'opacity', value: number): Command {
  const range = key === 'scale' ? SIZE_RANGE : OPACITY_RANGE;
  const clamped = Math.min(range.max, Math.max(range.min, value));
  return { cmd: 'set', arg: `${key}=${Number(clamped.toFixed(2))}` };
}

export const switchCommand = (petId: string): Command => ({ cmd: 'switch', arg: petId });

export function flagCommand(key: 'sounds' | 'effects', enabled: boolean): Command {
  return { cmd: 'set', arg: `${key}=${onOff(enabled)}` };
}

export const outfitCommand = (choice: string): Command => ({ cmd: 'set', arg: `outfit=${choice}` });

/** Starts the default focus timer, or stops the running one. */
export const timerCommand = (running: boolean): Command =>
  running ? { cmd: 'timer', arg: 'off' } : { cmd: 'timer' };

export const hideCommand: Command = { cmd: 'tuck' };
