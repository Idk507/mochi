import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { launchInfoSchema } from '../../src/core/protocol';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { hitRegionsSchema, isTrustedSender } from '../../src/main/ipc-validate';
import { scheduleScreenshot } from '../../src/main/screenshot';
import { buildLaunchInfo, ownAppImage, writeLaunchFile } from '../../src/main/system/launch';
import { linuxSwitches, RESTARTED_ENV, waylandRestartArgs } from '../../src/main/system/linux';
import {
  applyLoginItem,
  autostartFile,
  desktopEntry,
  quoteExecArg,
} from '../../src/main/system/login-item';
import { resolveResources } from '../../src/main/system/resources';
import { buildTrayMenu, type TrayActions } from '../../src/main/tray-menu';
import { recordingLogger, tempDir } from './helpers';

afterEach(() => vi.useRealTimers());

const environment = {
  isPackaged: true,
  execPath: 'C:\\Program Files\\Mochi\\Mochi.exe',
  appPath: 'C:\\code\\my mochi',
  appImage: undefined,
};

describe('launch.json', () => {
  it('starts a packaged app by its executable', () => {
    expect(buildLaunchInfo(environment, true)).toEqual({
      command: environment.execPath,
      args: [],
      autoStart: true,
    });
  });

  it('passes the app folder in development', () => {
    expect(buildLaunchInfo({ ...environment, isPackaged: false }, false)).toEqual({
      command: environment.execPath,
      args: [environment.appPath],
      autoStart: false,
    });
  });

  it('points at the AppImage file rather than its temporary mount', () => {
    const info = buildLaunchInfo({ ...environment, appImage: '/apps/Mochi.AppImage' }, true);
    expect(info.command).toBe('/apps/Mochi.AppImage');
  });

  it('ignores an AppImage variable inherited from another app', () => {
    const env = { APPIMAGE: '/apps/Mochi.AppImage', APPDIR: '/tmp/.mount_Mochi' };
    const inside = '/tmp/.mount_Mochi/mochi';
    expect(ownAppImage(env, inside, true)).toBe(env.APPIMAGE);
    expect(ownAppImage(env, '/opt/Mochi/mochi', true)).toBeUndefined();
    expect(ownAppImage(env, inside, false)).toBeUndefined();
    expect(ownAppImage({ APPIMAGE: env.APPIMAGE }, inside, true)).toBeUndefined();
  });

  it('writes a file the hook can read', () => {
    const file = join(tempDir(), 'launch.json');
    writeLaunchFile(file, buildLaunchInfo(environment, true));
    expect(launchInfoSchema.parse(JSON.parse(readFileSync(file, 'utf8'))).autoStart).toBe(true);
  });
});

describe('launch at login', () => {
  const launch = { command: '/opt/My Apps/mochi', args: ['/src/app'] };

  it('leaves quoting to Electron on Windows', () => {
    const app = { setLoginItemSettings: vi.fn() };
    applyLoginItem(true, { platform: 'win32', app, launch });
    expect(app.setLoginItemSettings).toHaveBeenCalledWith({
      openAtLogin: true,
      path: launch.command,
      args: ['/src/app'],
    });
    applyLoginItem(false, { platform: 'darwin', app, launch });
    expect(app.setLoginItemSettings).toHaveBeenLastCalledWith({ openAtLogin: false });
  });

  it('writes and removes an autostart file on Linux', () => {
    const app = { setLoginItemSettings: vi.fn() };
    const desktopFile = join(tempDir(), 'autostart', 'mochi.desktop');
    applyLoginItem(true, { platform: 'linux', app, launch, desktopFile });
    expect(readFileSync(desktopFile, 'utf8')).toContain('Exec="/opt/My Apps/mochi" "/src/app"\n');
    applyLoginItem(false, { platform: 'linux', app, launch, desktopFile });
    expect(existsSync(desktopFile)).toBe(false);
    expect(app.setLoginItemSettings).not.toHaveBeenCalled();
  });

  it('escapes desktop entry arguments as the specification requires', () => {
    expect(quoteExecArg('a$b')).toBe('"a\\\\$b"');
    expect(quoteExecArg('a"b')).toBe('"a\\\\"b"');
    expect(quoteExecArg('a\\b')).toBe('"a\\\\\\\\b"');
    expect(quoteExecArg('100%')).toBe('"100%%"');
    expect(() => desktopEntry({ command: 'a\nExec=evil', args: [] })).toThrow();
  });

  it('follows XDG_CONFIG_HOME when it is absolute', () => {
    const home = resolve('home');
    const custom = resolve('config');
    const tail = join('autostart', 'mochi.desktop');
    expect(autostartFile({ XDG_CONFIG_HOME: custom }, home)).toBe(join(custom, tail));
    expect(autostartFile({ XDG_CONFIG_HOME: 'relative' }, home)).toBe(join(home, '.config', tail));
    expect(autostartFile({}, home)).toBe(join(home, '.config', tail));
  });
});

describe('Linux display', () => {
  const wayland = { WAYLAND_DISPLAY: 'wayland-0', DISPLAY: ':0' };

  it('asks for X11 only when an X server is there', () => {
    expect(linuxSwitches({ DISPLAY: ':0' })).toContainEqual(['ozone-platform', 'x11']);
    expect(linuxSwitches({})).toEqual([['enable-transparent-visuals']]);
  });

  it('restarts once on Wayland', () => {
    expect(waylandRestartArgs(['/mochi', '.'], wayland)).toEqual(['.', '--ozone-platform=x11']);
    expect(waylandRestartArgs(['/mochi', '--ozone-platform=x11'], wayland)).toBeNull();
    expect(waylandRestartArgs(['/mochi'], { ...wayland, [RESTARTED_ENV]: '1' })).toBeNull();
    expect(waylandRestartArgs(['/mochi'], { DISPLAY: ':0' })).toBeNull();
    expect(waylandRestartArgs(['/mochi'], { WAYLAND_DISPLAY: 'wayland-0' })).toBeNull();
    expect(
      waylandRestartArgs(['/mochi'], { ...wayland, ELECTRON_RENDERER_URL: 'http://localhost' }),
    ).toBeNull();
  });
});

describe('resources', () => {
  const mainDir = resolve('app', 'out', 'main');

  it('reads pets from the checkout in development', () => {
    const paths = resolveResources({ isPackaged: false, resourcesPath: 'res', mainDir });
    expect(paths.petsDir).toBe(resolve('app', 'pets'));
    expect(paths.trayIcon).toBe(resolve('app', 'build', 'tray.png'));
    expect(paths.preload).toBe(resolve('app', 'out', 'preload', 'index.js'));
  });

  it('reads pets from the resources folder when packaged', () => {
    const paths = resolveResources({ isPackaged: true, resourcesPath: 'res', mainDir });
    expect(paths.petsDir).toBe(join('res', 'pets'));
    expect(paths.trayIcon).toBe(join('res', 'tray.png'));
    expect(paths.indexHtml).toBe(resolve('app', 'out', 'renderer', 'index.html'));
  });
});

describe('tray menu', () => {
  const actions: TrayActions = {
    run: vi.fn(),
    showSessions: vi.fn(),
    openChat: vi.fn(),
    openDataFolder: vi.fn(),
    quit: vi.fn(),
  };
  const pets = [
    { id: 'mochi', name: 'Mochi' },
    { id: 'bolt', name: 'Nuts & Bolt' },
  ];
  const click = (item: unknown): void => (item as { click(): void }).click();
  const find = (settings = DEFAULT_SETTINGS) => {
    const menu = buildTrayMenu({ settings, pets }, actions);
    return (label: string) => menu.find((item) => item.label === label)!;
  };

  it('offers every control', () => {
    const item = find();
    for (const label of [
      'Minimise pet',
      'Quiet mode',
      'Focus mode',
      'Pet',
      'Size',
      'Opacity',
      'Desktop notifications',
      'Start when I sign in',
      'Start with Claude Code',
      'Open data folder',
      'Quit Mochi',
    ]) {
      expect(item(label), label).toBeDefined();
    }
    expect(find({ ...DEFAULT_SETTINGS, visible: false })('Bring pet back')).toBeDefined();
  });

  it('sends commands', () => {
    const item = find();
    click(item('Minimise pet'));
    expect(actions.run).toHaveBeenLastCalledWith({ cmd: 'tuck' });
    click(item('Quiet mode'));
    expect(actions.run).toHaveBeenLastCalledWith({ cmd: 'quiet', arg: 'on' });
    click(item('Start with Claude Code'));
    expect(actions.run).toHaveBeenLastCalledWith({ cmd: 'set', arg: 'autoStart=false' });
    const pet = item('Pet').submenu as { label: string }[];
    expect(pet[1]?.label).toBe('Nuts && Bolt');
    click(pet[1]);
    expect(actions.run).toHaveBeenLastCalledWith({ cmd: 'switch', arg: 'bolt' });
    click((item('Size').submenu as unknown[])[0]);
    expect(actions.run).toHaveBeenLastCalledWith({ cmd: 'set', arg: 'scale=0.5' });
    click(item('Quit Mochi'));
    expect(actions.quit).toHaveBeenCalled();
  });
});

describe('IPC validation', () => {
  it('accepts only the window top frame', () => {
    const mainFrame = {};
    const contents = { mainFrame };
    expect(isTrustedSender({ sender: contents, senderFrame: mainFrame }, contents)).toBe(true);
    expect(isTrustedSender({ sender: contents, senderFrame: {} }, contents)).toBe(false);
    expect(isTrustedSender({ sender: {}, senderFrame: mainFrame }, contents)).toBe(false);
    expect(isTrustedSender({ sender: contents, senderFrame: null }, contents)).toBe(false);
    expect(isTrustedSender({ sender: null, senderFrame: null }, null)).toBe(false);
  });

  it('bounds hit regions', () => {
    const rect = { x: 0, y: 0, width: 1, height: 1 };
    expect(hitRegionsSchema.safeParse([rect]).success).toBe(true);
    for (const bad of [
      Array.from({ length: 33 }, () => rect),
      [{ ...rect, width: -1 }],
      [{ ...rect, x: Infinity }],
      [{ ...rect, y: NaN }],
      [{ x: 0 }],
      'all',
    ]) {
      expect(hitRegionsSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe('screenshot mode', () => {
  const quit = vi.fn();

  it('is off unless asked for', () => {
    const capture = vi.fn();
    const logger = recordingLogger();
    expect(scheduleScreenshot({ env: {}, capture, quit, logger })).toBe(false);
  });

  it('captures after the delay, writes the file and quits', async () => {
    vi.useFakeTimers();
    const file = join(tempDir(), 'shots', 'pet.png');
    const done = vi.fn();
    scheduleScreenshot({
      env: { MOCHI_SCREENSHOT: file, MOCHI_SCREENSHOT_DELAY: '50' },
      capture: async () => Buffer.from('png'),
      quit: done,
      logger: recordingLogger(),
    });
    await vi.advanceTimersByTimeAsync(49);
    expect(existsSync(file)).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(readFileSync(file, 'utf8')).toBe('png');
    expect(done).toHaveBeenCalled();
  });

  it('still quits when the capture fails', async () => {
    vi.useFakeTimers();
    const done = vi.fn();
    const logger = recordingLogger();
    scheduleScreenshot({
      env: { MOCHI_SCREENSHOT: join(tempDir(), 'x.png') },
      capture: () => Promise.reject(new Error('no window')),
      quit: done,
      logger,
    });
    await vi.advanceTimersByTimeAsync(3000);
    expect(done).toHaveBeenCalled();
    expect(logger.entries.join()).toContain('no window');
  });
});
