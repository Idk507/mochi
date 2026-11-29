// The tray menu as data, so it can be tested without Electron.
import type { MenuItemConstructorOptions } from 'electron';
import type { Command, PetSummary } from '../core/protocol';
import type { Settings } from '../core/settings';

export type TrayActions = {
  run(command: Command): void;
  showSessions(): void;
  openChat(): void;
  openDataFolder(): void;
  quit(): void;
};

export type TrayState = { settings: Settings; pets: Pick<PetSummary, 'id' | 'name'>[] };

const SCALES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const OPACITIES = [0.4, 0.6, 0.8, 1];

export function buildTrayMenu(
  { settings, pets }: TrayState,
  actions: TrayActions,
): MenuItemConstructorOptions[] {
  const set = (key: string, value: string | number | boolean): void =>
    actions.run({ cmd: 'set', arg: `${key}=${value}` });
  const choices = (key: 'scale' | 'opacity', values: number[]): MenuItemConstructorOptions[] =>
    values.map((value) => ({
      label: `${Math.round(value * 100)}%`,
      // Not radio: the CLI can set an in-between value, and a radio group always ticks one.
      type: 'checkbox',
      checked: settings[key] === value,
      click: () => set(key, value),
    }));
  const toggle = (
    label: string,
    key: 'autoStart' | 'osNotifications' | 'launchAtLogin',
  ): MenuItemConstructorOptions => ({
    label,
    type: 'checkbox',
    checked: settings[key],
    click: () => set(key, !settings[key]),
  });
  const mode = (label: string, key: 'quiet' | 'focus'): MenuItemConstructorOptions => ({
    label,
    type: 'checkbox',
    checked: settings[key],
    click: () => actions.run({ cmd: key, arg: settings[key] ? 'off' : 'on' }),
  });

  return [
    {
      label: settings.visible ? 'Minimise pet' : 'Bring pet back',
      click: () => actions.run({ cmd: settings.visible ? 'tuck' : 'wake' }),
    },
    { label: 'Chat with Claude', click: () => actions.openChat() },
    { label: 'Show sessions', click: () => actions.showSessions() },
    { type: 'separator' },
    mode('Quiet mode', 'quiet'),
    mode('Focus mode', 'focus'),
    { type: 'separator' },
    {
      label: 'Pet',
      enabled: pets.length > 0,
      submenu: pets.map(({ id, name }) => ({
        // A single & would be read as a keyboard mnemonic.
        label: name.replaceAll('&', '&&'),
        type: 'radio',
        checked: settings.petId === id,
        click: () => actions.run({ cmd: 'switch', arg: id }),
      })),
    },
    { label: 'Size', submenu: choices('scale', SCALES) },
    { label: 'Opacity', submenu: choices('opacity', OPACITIES) },
    { type: 'separator' },
    toggle('Desktop notifications', 'osNotifications'),
    toggle('Start when I sign in', 'launchAtLogin'),
    toggle('Start with Claude Code', 'autoStart'),
    { type: 'separator' },
    { label: 'Open data folder', click: () => actions.openDataFolder() },
    { label: 'Quit Mochi', click: () => actions.quit() },
  ];
}
