import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { commandSchema } from '../../src/core/protocol';
import { petEventSchema } from '../../src/core/events';
import { fixtureNames, removeDir, tempDir, type FakeDaemon } from '../hook/helpers';
import { cli, startApp, STATUS } from './harness';

let home = '';
let app: FakeDaemon | null = null;
beforeEach(() => {
  home = tempDir('cli');
});
afterEach(async () => {
  await app?.close();
  app = null;
  removeDir(home);
});

describe('commands sent to the app', () => {
  it.each([
    [['wake'], { cmd: 'wake' }],
    [['tuck'], { cmd: 'tuck' }],
    [['toggle'], { cmd: 'toggle' }],
    [['stop'], { cmd: 'stop' }],
    [['switch', 'bolt'], { cmd: 'switch', arg: 'bolt' }],
    [['quiet'], { cmd: 'quiet' }],
    [['quiet', 'ON'], { cmd: 'quiet', arg: 'on' }],
    [['focus', 'off'], { cmd: 'focus', arg: 'off' }],
    [['set', 'scale=1.5'], { cmd: 'set', arg: 'scale=1.5' }],
    [['set', 'userName=Ada', 'Lovelace'], { cmd: 'set', arg: 'userName=Ada Lovelace' }],
  ])('%j', async (argv, expected) => {
    app = await startApp(home);
    expect(await cli(home, argv)).toEqual({ code: 0, out: 'Done.', err: '' });
    expect(commandSchema.parse(app.requests[0]?.body)).toEqual(expected);
    expect(app.requests[0]?.auth).toMatch(/^Bearer [a-f0-9]{64}$/);
  });

  it.each([
    [['switch']],
    [['switch', '../etc']],
    [['quiet', 'maybe']],
    [['set', 'volume=1']],
    [['set', 'scale']],
    [['set', `userName=${'x'.repeat(200)}`]],
    [['wake', 'now']],
    [['dance']],
  ])('rejects %j with exit code 2', async (argv) => {
    app = await startApp(home);
    const result = await cli(home, argv);
    expect(result.code).toBe(2);
    expect(result.err).not.toBe('');
    expect(app.requests).toHaveLength(0);
  });

  it('reports a refusal from the app', async () => {
    app = await startApp(home, () => ({
      status: 400,
      body: { ok: false, message: 'No pet called "x".' },
    }));
    expect(await cli(home, ['switch', 'x'])).toMatchObject({ code: 1, err: 'No pet called "x".' });
  });

  it('explains when the app is not running, and lets stop succeed', async () => {
    const wake = await cli(home, ['wake']);
    expect(wake.code).toBe(1);
    expect(wake.err).toContain('mochi start');
    expect(await cli(home, ['stop'])).toMatchObject({ code: 0, out: 'Mochi is not running.' });
    expect((await cli(home, ['status'])).code).toBe(1);
  });

  it('explains a rejected token', async () => {
    app = await startApp(home, () => ({ status: 401 }));
    const result = await cli(home, ['status']);
    expect(result).toMatchObject({ code: 1 });
    expect(result.err).toContain('token');
  });

  it('prints help', async () => {
    for (const argv of [[], ['help'], ['--help']]) {
      const result = await cli(home, argv);
      expect(result.code).toBe(0);
      expect(result.out).toContain('Usage: mochi');
    }
  });
});

describe('status and statusline', () => {
  it('summarises the app', async () => {
    app = await startApp(home);
    const { code, out } = await cli(home, ['status']);
    expect(code).toBe(0);
    expect(out).toContain('New friend (3/100)');
    expect(out).toContain('demo-app: working (Bash)');
  });

  it('prints one line for this session', async () => {
    app = await startApp(home);
    const result = await cli(home, ['statusline'], { input: '{"session_id":"one"}' });
    expect(result).toEqual({ code: 0, out: '🔨 Mochi: working (Bash)', err: '' });
  });

  it('shows the mood when no session is active', async () => {
    app = await startApp(home, () => ({
      status: 200,
      body: { ...STATUS, emotion: 'sleepy', sessions: [] },
    }));
    expect((await cli(home, ['statusline'], { input: 'junk' })).out).toBe('😴 Mochi: sleepy');
  });

  it.each([
    ['app off', null],
    ['nonsense reply', { status: 200, body: { hello: 1 } }],
  ])('never fails: %s', async (_label, reply) => {
    if (reply) app = await startApp(home, () => reply);
    const stdin = new Readable({ read() {} }); // never ends
    const result = await cli(home, ['statusline'], { stdin });
    expect(result).toEqual({ code: 0, out: '💤 Mochi: off', err: '' });
  });
});

describe('simulate', () => {
  it('replays all fixtures as valid events', async () => {
    app = await startApp(home);
    const result = await cli(home, ['simulate']);
    expect(result.code).toBe(0);
    expect(app.requests).toHaveLength(fixtureNames().length - 1); // idle_prompt is ignored
    app.requests.forEach((request) => petEventSchema.parse(request.body));
    expect(result.out).toContain('08-notification-idle.json -> (ignored)');
  });

  it('replays one fixture by name and reports unknown ones', async () => {
    app = await startApp(home);
    expect((await cli(home, ['simulate', '22-stop'])).out).toContain('Sent 1 event(s).');
    expect((await cli(home, ['simulate', 'nope'])).code).toBe(1);
  });

  it('fails clearly without the app', async () => {
    const result = await cli(home, ['simulate']);
    expect(result.code).toBe(1);
    expect(result.err).toContain('not running');
  });
});
