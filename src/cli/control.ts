// Commands that are forwarded to the running app: stop, wake, tuck, switch, quiet, set, ...
import { PET_ID_PATTERN } from '../core/petpack';
import { OUTFIT_CHOICES } from '../core/wardrobe';
import { commandSchema, type Command } from '../core/protocol';
import { DaemonError, sendCommand } from './client';
import { EXIT, type Io } from './io';

export const SETTING_KEYS = [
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
];

export type Parsed = { command: Command } | { usage: string };

export function parseControl(
  name:
    | 'stop'
    | 'wake'
    | 'tuck'
    | 'toggle'
    | 'switch'
    | 'quiet'
    | 'focus'
    | 'set'
    | 'timer'
    | 'wear'
    | 'chat',
  args: string[],
): Parsed {
  const [first, ...rest] = args;
  switch (name) {
    case 'timer': {
      if (first === undefined) return { command: { cmd: name } };
      const value = first.toLowerCase();
      return rest.length === 0 && /^(off|[0-9]{1,3})$/.test(value)
        ? { command: { cmd: name, arg: value } }
        : { usage: 'mochi timer [minutes|off]' };
    }
    case 'wear':
      return first && rest.length === 0 && (OUTFIT_CHOICES as readonly string[]).includes(first)
        ? { command: { cmd: 'set', arg: `outfit=${first}` } }
        : { usage: `mochi wear <${OUTFIT_CHOICES.join('|')}>` };
    case 'switch':
      return first && rest.length === 0 && PET_ID_PATTERN.test(first)
        ? { command: { cmd: name, arg: first } }
        : { usage: 'mochi switch <id>   (lowercase letters, digits and "-")' };
    case 'quiet':
    case 'focus': {
      if (first === undefined) return { command: { cmd: name } };
      const value = first.toLowerCase();
      return (value === 'on' || value === 'off') && rest.length === 0
        ? { command: { cmd: name, arg: value } }
        : { usage: `mochi ${name} [on|off]` };
    }
    case 'set': {
      // The value may contain spaces: mochi set userName=Ada Lovelace
      const pair = args.join(' ');
      const key = pair.slice(0, Math.max(0, pair.indexOf('=')));
      const parsed = commandSchema.safeParse({ cmd: name, arg: pair });
      return SETTING_KEYS.includes(key) && parsed.success
        ? { command: parsed.data }
        : { usage: `mochi set key=value   (keys: ${SETTING_KEYS.join(', ')})` };
    }
    default:
      return first === undefined ? { command: { cmd: name } } : { usage: `mochi ${name}` };
  }
}

export async function runControl(io: Io, command: Command): Promise<number> {
  try {
    const response = await sendCommand(io.env, command);
    (response.ok ? io.out : io.err)(response.message);
    return response.ok ? EXIT.ok : EXIT.failed;
  } catch (error) {
    // Stopping something that is already stopped is not a failure.
    if (command.cmd === 'stop' && error instanceof DaemonError && error.reason === 'offline') {
      io.out('Mochi is not running.');
      return EXIT.ok;
    }
    throw error;
  }
}
