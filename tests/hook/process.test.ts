// Runs the real bundled hook as a process: silence, exit code, timing and delivery.
import { createServer, type AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { HOOK } from '../../src/core/config';
import { petEventSchema } from '../../src/core/events';
import * as help from './helpers';
import { bundleHook, runHook, type Result } from './runHook';

/** Generous bounds for slow CI; the real timings are printed at the end. */
const QUICK_MS = 1500;
const LIMIT_MS = HOOK.background.deadlineMs + 2000;
const payload = JSON.stringify(help.fixture('18-post-tool-use-bash-test.json'));
const sessionEnd = JSON.stringify({ hook_event_name: 'SessionEnd', session_id: 's', cwd: '/w' });
const timings: Record<string, number[]> = {};
let bundle = '';
let hook = '';
let home = '';

async function run(label: string, input: string | Buffer | null): Promise<Result> {
  const result = await runHook(hook, home, input);
  (timings[label] ??= []).push(result.ms);
  return result;
}

function expectSilent(result: Result, limit = LIMIT_MS): void {
  expect(result).toMatchObject({ code: 0, stdout: '', stderr: '' });
  expect(result.ms).toBeLessThan(limit);
}

beforeAll(async () => {
  bundle = help.tempDir('bundle');
  hook = await bundleHook(bundle);
  // The first run pays for a cold disk cache.
  await runHook(hook, bundle, payload);
}, 60_000);
beforeEach(() => {
  home = help.tempDir('home');
});
afterEach(() => help.removeDir(home));
afterAll(() => {
  help.removeDir(bundle);
  for (const [label, list] of Object.entries(timings)) {
    console.info(`hook timing, ${label}: ${list.join(', ')} ms (including process spawn)`);
  }
});

describe('bundled hook process', () => {
  it('exits quickly when the app is not running', async () => {
    for (let i = 0; i < 5; i++) expectSilent(await run('daemon off', payload), QUICK_MS);
  });

  it('gives up on a dead port', async () => {
    help.writeDaemon(home, await help.deadPort());
    for (let i = 0; i < 5; i++) expectSilent(await run('dead port', payload));
  });

  it('gives up on a server that never answers', async () => {
    // The hook exits mid-request, so the server side sees a reset: expected, not a failure.
    const silent = createServer((socket) => socket.on('error', () => {}));
    await new Promise<void>((done) => silent.listen(0, '127.0.0.1', done));
    help.writeDaemon(home, (silent.address() as AddressInfo).port);
    for (let i = 0; i < 3; i++) expectSilent(await run('silent server', payload));
    // Claude Code waits for SessionEnd, so it must not hang around for the long limit.
    const waited = await run('silent server, SessionEnd', sessionEnd);
    expectSilent(waited, HOOK.background.postTimeoutMs);
    silent.close();
  });

  it('waits for a slow app when running in the background', async () => {
    const slow = createServer((socket) => {
      socket.on('error', () => {});
      // Answers well after the old 150 ms limit.
      socket.once('data', () =>
        setTimeout(() => socket.end('HTTP/1.1 204 No Content\r\n\r\n'), 400),
      );
    });
    await new Promise<void>((done) => slow.listen(0, '127.0.0.1', done));
    help.writeDaemon(home, (slow.address() as AddressInfo).port);
    const result = await run('slow app', payload);
    expectSilent(result);
    expect(result.ms).toBeGreaterThanOrEqual(350);
    slow.close();
  });

  it.each([
    ['garbage', 'not json {{{'],
    ['empty', ''],
    ['binary', Buffer.from([0, 255, 254, 1, 2])],
    ['wrong shape', '[1,2,3]'],
  ])('swallows %s stdin', async (_label, input) => {
    expectSilent(await run('bad stdin', input));
  });

  it('drops oversized input without crashing', async () => {
    const daemon = await help.fakeDaemon();
    help.writeDaemon(home, daemon.port);
    const huge = JSON.stringify({
      ...help.fixture('02-user-prompt-submit.json'),
      prompt: 'x'.repeat(20 * 1024 * 1024),
    });
    expectSilent(await run('20 MB stdin', huge));
    expect(daemon.requests).toHaveLength(0);
    await daemon.close();
  });

  it('kills itself when stdin never closes', async () => {
    expectSilent(await run('open stdin', null));
  });

  it('delivers a valid event with the token', async () => {
    const daemon = await help.fakeDaemon();
    help.writeDaemon(home, daemon.port);
    // A loaded machine can miss the deadline, which loses the event by design: allow retries.
    for (let i = 0; i < 10 && daemon.requests.length === 0; i++) {
      expectSilent(await run('delivery', payload));
    }
    const [request] = daemon.requests;
    await daemon.close();
    expect(request).toMatchObject({ method: 'POST', url: '/events' });
    expect(request?.auth).toBe(`Bearer ${help.TOKEN}`);
    const event = petEventSchema.parse(request?.body);
    expect(event).toMatchObject({ kind: 'tool_end', project: 'demo-app' });
    expect(Math.abs(Date.now() - event.ts)).toBeLessThan(60_000);
  });
});
