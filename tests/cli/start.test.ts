// `mochi start` logic with a fake spawn: Electron is never launched or downloaded.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { electronBinary, findAppRoot, planLaunch } from '../../src/cli/appRoot';
import type { Io } from '../../src/cli/io';
import { runStart } from '../../src/cli/start';
import { removeDir, ROOT, tempDir, type FakeDaemon } from '../hook/helpers';
import { startApp } from './harness';

let home = '';
let project = '';
let app: FakeDaemon | null = null;
beforeEach(() => {
  home = tempDir('start-home');
  project = tempDir('start project');
});
afterEach(async () => {
  await app?.close();
  app = null;
  removeDir(home);
  removeDir(project);
});

function put(relative: string, content = ''): string {
  const file = join(project, relative);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
  return file;
}

const makeProject = () => put('package.json', '{"name":"mochi-pet"}');

function io(cliDir = join(project, 'plugin', 'dist')) {
  const lines: string[] = [];
  const value: Io = {
    out: (text) => lines.push(text),
    err: (text) => lines.push(text),
    env: { MOCHI_HOME: home },
    cliDir,
    stdin: Readable.from([]),
  };
  return { value, lines };
}

const idle = () => spawn(process.execPath, ['-e', '0']);

describe('finding the app', () => {
  it('walks up from dist/ and plugin/dist/', () => {
    expect(findAppRoot(join(ROOT, 'dist'))).toBe(ROOT);
    expect(findAppRoot(join(ROOT, 'plugin', 'dist'))).toBe(ROOT);
    expect(findAppRoot(project)).toBeNull();
  });

  it('prefers launch.json', () => {
    const launch = { command: process.execPath, args: ['x'], autoStart: false };
    writeFileSync(join(home, 'launch.json'), JSON.stringify(launch));
    expect(planLaunch({ MOCHI_HOME: home }, project)).toEqual({
      command: process.execPath,
      args: ['x'],
    });
  });

  it('falls back to the project when launch.json is stale', () => {
    const launch = { command: join(home, 'gone.exe'), args: [], autoStart: true };
    writeFileSync(join(home, 'launch.json'), JSON.stringify(launch));
    makeProject();
    put('out/main/index.js');
    put('node_modules/electron/path.txt', 'electron.exe');
    const binary = put('node_modules/electron/dist/electron.exe');
    expect(electronBinary(project)).toBe(binary);
    expect(planLaunch({ MOCHI_HOME: home }, join(project, 'dist'))).toEqual({
      command: binary,
      args: [project],
    });
  });

  it('names everything that is missing', async () => {
    makeProject();
    const { value, lines } = io();
    expect(await runStart(value, { waitMs: 0, spawn: idle })).toBe(1);
    expect(lines.join('\n')).toContain('npm run build');
    expect(lines.join('\n')).toContain('install-electron');
  });

  it('explains when there is no project at all', async () => {
    const { value, lines } = io(home);
    expect(await runStart(value, { waitMs: 0, spawn: idle })).toBe(1);
    expect(lines.join('\n')).toContain('Cannot find the Mochi app');
  });
});

describe('starting', () => {
  const useLaunchJson = () => {
    const launch = { command: process.execPath, args: ['app'], autoStart: true };
    writeFileSync(join(home, 'launch.json'), JSON.stringify(launch));
  };

  it('does nothing when already running', async () => {
    app = await startApp(home);
    const { value, lines } = io();
    let spawned = false;
    const options = { waitMs: 0, spawn: () => ((spawned = true), idle()) };
    expect(await runStart(value, options)).toBe(0);
    expect(spawned).toBe(false);
    expect(lines).toEqual(['Mochi is already running.']);
  });

  it('launches and waits until the app answers', async () => {
    useLaunchJson();
    const { value, lines } = io();
    const calls: unknown[] = [];
    const code = await runStart(value, {
      waitMs: 8000,
      spawn: (command, args) => {
        calls.push([command, args]);
        setTimeout(() => void startApp(home).then((daemon) => (app = daemon)), 100);
        return idle();
      },
    });
    expect(code).toBe(0);
    expect(calls).toEqual([[process.execPath, ['app']]]);
    expect(lines).toEqual(['Mochi is awake.']);
  });

  it('reports an app that never answers', async () => {
    useLaunchJson();
    const { value, lines } = io();
    expect(await runStart(value, { waitMs: 400, spawn: idle })).toBe(1);
    expect(lines.join()).toContain('has not answered');
  });

  it('reports a command that cannot be spawned', async () => {
    useLaunchJson();
    const { value, lines } = io();
    const broken = (): ChildProcess => spawn(join(home, 'missing-program'));
    expect(await runStart(value, { waitMs: 5000, spawn: broken })).toBe(1);
    expect(lines.join()).toContain('Could not start the app');
  });
});
