import { existsSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { autoStart, AUTOSTART_THROTTLE_MS, claimStart } from '../../src/hook/autostart';
import { dataPaths } from '../../src/shared/paths';
import * as help from './helpers';
import { bundleHook, runHook } from './runHook';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let home = '';
beforeEach(() => {
  home = help.tempDir('auto');
});
afterEach(() => help.removeDir(home));

/** A stand-in app that records each launch and stays alive for `aliveMs`. */
function installFakeApp(autoStartOn: boolean, aliveMs: number): () => string {
  const marker = join(home, 'started.log');
  const app = join(home, 'fake app.cjs');
  writeFileSync(
    app,
    `require('fs').appendFileSync(${JSON.stringify(marker)}, 'x');` +
      `setTimeout(() => {}, ${aliveMs});`,
  );
  const launch = { command: process.execPath, args: [app], autoStart: autoStartOn };
  writeFileSync(join(home, 'launch.json'), JSON.stringify(launch));
  return () => (existsSync(marker) ? readFileSync(marker, 'utf8') : '');
}

async function settled(launches: () => string): Promise<string> {
  for (let i = 0; i < 50 && launches() === ''; i++) await wait(100);
  await wait(300);
  return launches();
}

describe('throttle', () => {
  it('lets one caller win per window', () => {
    const stamp = join(home, 'autostart.stamp');
    const now = Date.now();
    expect(claimStart(stamp, now)).toBe(true);
    expect(claimStart(stamp, now)).toBe(false);
    const old = new Date(now - AUTOSTART_THROTTLE_MS - 1000);
    utimesSync(stamp, old, old);
    expect(claimStart(stamp, Date.now())).toBe(true);
    expect(claimStart(stamp, Date.now())).toBe(false);
  });

  it('does nothing without launch.json or with auto-start off', async () => {
    const paths = dataPaths({ MOCHI_HOME: home });
    expect(autoStart(paths, Date.now())).toBe(false);
    const launches = installFakeApp(false, 0);
    expect(autoStart(paths, Date.now())).toBe(false);
    await wait(300);
    expect(launches()).toBe('');
  });
});

describe('hook auto-start', () => {
  const payload = JSON.stringify(help.fixture('01-session-start.json'));
  let bundle = '';
  let hook = '';
  beforeAll(async () => {
    bundle = help.tempDir('auto-bundle');
    hook = await bundleHook(bundle);
  }, 60_000);
  afterAll(() => help.removeDir(bundle));

  /** Retries because a loaded machine may hit the deadline before the launch. */
  async function runUntilStarted(launches: () => string) {
    for (let i = 0; i < 10 && launches() === ''; i++) {
      await runHook(hook, home, payload);
      await wait(200);
    }
  }

  it('starts once for many hooks, without waiting for the app', async () => {
    const launches = installFakeApp(true, 5000);
    const results = await Promise.all(
      Array.from({ length: 6 }, () => runHook(hook, home, payload)),
    );
    results.forEach((result) => expect(result).toMatchObject({ code: 0, stdout: '', stderr: '' }));
    // The hook's pipes close long before the 5 s app exits.
    expect(Math.max(...results.map((result) => result.ms))).toBeLessThan(4000);
    await runUntilStarted(launches);
    expect(await settled(launches)).toBe('x');
    await wait(5000);
  }, 30_000);

  it('starts the app when daemon.json points at a dead port', async () => {
    help.writeDaemon(home, await help.deadPort());
    const launches = installFakeApp(true, 0);
    await runUntilStarted(launches);
    expect(await settled(launches)).toBe('x');
  });

  it('does not start anything for a live app or a closing session', async () => {
    const launches = installFakeApp(true, 0);
    await runHook(hook, home, JSON.stringify(help.fixture('24-session-end.json')));
    const daemon = await help.fakeDaemon(() => ({ status: 401 }));
    help.writeDaemon(home, daemon.port);
    await runHook(hook, home, payload);
    await wait(500);
    await daemon.close();
    expect(launches()).toBe('');
    expect(existsSync(join(home, 'autostart.stamp'))).toBe(false);
  });
});
