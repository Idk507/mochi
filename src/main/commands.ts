// Turns a command into a settings change and a reply. Pure.
import { FOCUS_TIMER } from '../core/config';
import type { Command, CommandResponse } from '../core/protocol';
import { settingsSchema, type Settings } from '../core/settings';

export const SETTABLE_KEYS = [
  'scale',
  'opacity',
  'anchor',
  'autoStart',
  'osNotifications',
  'launchAtLogin',
  'userName',
  'sounds',
  'effects',
  'outfit',
] as const;

type SettableKey = (typeof SETTABLE_KEYS)[number];

export type CommandPlan = CommandResponse & {
  patch?: Partial<Settings>;
  quit?: boolean;
  /** Minutes to count down; 0 stops the timer. */
  timer?: number;
  openChat?: boolean;
};

const fail = (message: string): CommandPlan => ({ ok: false, message });
const done = (message: string, patch: Partial<Settings>): CommandPlan => ({
  ok: true,
  message,
  patch,
});

const isSettable = (key: string): key is SettableKey =>
  (SETTABLE_KEYS as readonly string[]).includes(key);

function parseFlag(value: string): boolean | undefined {
  if (value === 'on' || value === 'true') return true;
  if (value === 'off' || value === 'false') return false;
  return undefined;
}

function parseValue(key: SettableKey, raw: string): unknown {
  if (key === 'userName') return raw.trim();
  const value = raw.trim();
  if (key === 'anchor' || key === 'outfit') return value;
  if (key === 'scale' || key === 'opacity') return value === '' ? undefined : Number(value);
  return parseFlag(value);
}

function planSet(arg: string, settings: Settings): CommandPlan {
  const split = arg.indexOf('=');
  const key = arg.slice(0, Math.max(split, 0)).trim();
  if (split < 0 || !isSettable(key)) {
    return fail(`Use set key=value, where key is one of: ${SETTABLE_KEYS.join(', ')}.`);
  }
  const value = parseValue(key, arg.slice(split + 1));
  const parsed = settingsSchema.safeParse({ ...settings, [key]: value });
  if (!parsed.success) return fail(`Invalid value for ${key}.`);
  const patch: Partial<Settings> = { [key]: parsed.data[key] };
  // Choosing a corner forgets the dragged position.
  if (key === 'anchor' && parsed.data.anchor !== settings.anchor) {
    patch.windowPosition = null;
    // Freed from a corner, the pet keeps sitting in it.
    if (parsed.data.anchor === 'free' && settings.anchor !== 'free') {
      patch.windowCorner = settings.anchor;
    }
  }
  return done(`${key} set to ${String(parsed.data[key])}.`, patch);
}

function planMode(mode: 'quiet' | 'focus', arg: string | undefined, now: boolean): CommandPlan {
  const next = arg === undefined || arg === '' ? !now : parseFlag(arg);
  if (next === undefined) return fail(`Use ${mode} on, ${mode} off, or just ${mode}.`);
  const label = mode === 'quiet' ? 'Quiet' : 'Focus';
  return done(`${label} mode ${next ? 'on' : 'off'}.`, { [mode]: next });
}

function planTimer(arg: string | undefined): CommandPlan {
  if (arg === 'off') return { ok: true, message: 'Focus timer stopped.', timer: 0 };
  const minutes = arg === undefined || arg === '' ? FOCUS_TIMER.defaultMinutes : Number(arg);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > FOCUS_TIMER.maxMinutes) {
    return fail(`Use timer <1-${FOCUS_TIMER.maxMinutes} minutes> or timer off.`);
  }
  return { ok: true, message: `Focus timer: ${minutes} min.`, timer: minutes };
}

export function planCommand(
  { cmd, arg }: Command,
  settings: Settings,
  petExists: (id: string) => boolean,
): CommandPlan {
  switch (cmd) {
    case 'wake':
      return done('Mochi is awake.', { visible: true });
    case 'tuck':
      return done('Mochi is tucked away.', { visible: false });
    case 'toggle':
      return planCommand({ cmd: settings.visible ? 'tuck' : 'wake' }, settings, petExists);
    case 'quiet':
    case 'focus':
      return planMode(cmd, arg, settings[cmd]);
    case 'switch':
      if (!arg) return fail('Name a pet, for example: switch mochi.');
      if (!petExists(arg)) return fail(`No usable pet called "${arg}".`);
      return done(`Switched to ${arg}.`, { petId: arg });
    case 'set':
      return planSet(arg ?? '', settings);
    case 'timer':
      return planTimer(arg);
    case 'chat':
      return { ok: true, message: 'Opening the chat.', openChat: true };
    case 'stop':
      return { ok: true, message: 'Mochi is going to sleep. Bye!', quit: true };
  }
}
