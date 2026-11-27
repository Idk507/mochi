// "Launch at login": the OS API on Windows and macOS, an XDG autostart file on Linux.
import { rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import type { LaunchInfo } from '../../core/protocol';
import { writeFileAtomic } from '../atomic-write';

/** The part of Electron's `app` used here. */
export type LoginItemApp = {
  setLoginItemSettings(settings: { openAtLogin: boolean; path?: string; args?: string[] }): void;
};

/** Quoting from the Desktop Entry Specification's `Exec` rules (both escaping layers). */
export function quoteExecArg(value: string): string {
  if (/[\r\n\0]/.test(value)) throw new Error('control characters cannot go in a desktop entry');
  const escaped = value
    .replaceAll('\\', '\\\\\\\\')
    .replace(/["`$]/g, (char) => `\\\\${char}`)
    .replaceAll('%', '%%');
  return `"${escaped}"`;
}

export function desktopEntry({ command, args }: Pick<LaunchInfo, 'command' | 'args'>): string {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Mochi',
    'Comment=Desktop pet companion for Claude Code',
    `Exec=${[command, ...args].map(quoteExecArg).join(' ')}`,
    'Terminal=false',
    'X-GNOME-Autostart-enabled=true',
    '',
  ].join('\n');
}

export function autostartFile(env: NodeJS.ProcessEnv = process.env, home = homedir()): string {
  const configured = env['XDG_CONFIG_HOME'];
  // The XDG spec says relative paths are to be ignored.
  const config = configured && isAbsolute(configured) ? configured : join(home, '.config');
  return join(config, 'autostart', 'mochi.desktop');
}

export type LoginItemOptions = {
  platform: NodeJS.Platform;
  app: LoginItemApp;
  launch: Pick<LaunchInfo, 'command' | 'args'>;
  desktopFile?: string;
};

export function applyLoginItem(enabled: boolean, options: LoginItemOptions): void {
  const { platform, app, launch } = options;
  if (platform === 'linux') {
    const file = options.desktopFile ?? autostartFile();
    if (enabled) writeFileAtomic(file, desktopEntry(launch), 0o644);
    else rmSync(file, { force: true });
    return;
  }
  app.setLoginItemSettings({
    openAtLogin: enabled,
    // Only Windows honours these; arguments there must arrive already quoted.
    ...(platform === 'win32'
      ? { path: launch.command, args: launch.args.map((arg) => `"${arg}"`) }
      : {}),
  });
}
