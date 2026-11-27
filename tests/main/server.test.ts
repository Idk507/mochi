import { readFileSync, existsSync } from 'node:fs';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NET } from '../../src/core/config';
import { daemonInfoSchema, type StatusResponse } from '../../src/core/protocol';
import { isAuthorized, isLoopbackHost } from '../../src/main/http';
import { createToken, startServer, type RunningServer } from '../../src/main/server';
import type { ServerHandlers } from '../../src/main/server';
import { startDaemon } from '../../src/main/start-daemon';
import { recordingLogger, tempDir } from './helpers';

const token = createToken();
const status = { version: '1.0.0', visible: true, sessions: [] } as unknown as StatusResponse;
const event = { v: 1, ts: 1, sessionId: 's1', project: 'app', kind: 'prompt' };
const running: RunningServer[] = [];

afterEach(async () => {
  await Promise.all(running.splice(0).map((server) => server.close()));
});

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, NET.host, resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

async function start(overrides: Partial<ServerHandlers> = {}) {
  const handlers = {
    onEvent: vi.fn(),
    onCommand: vi.fn(() => ({ ok: true, message: 'done' })),
    getStatus: vi.fn(() => status),
    ...overrides,
  };
  const logger = recordingLogger();
  const server = await startServer({ token, handlers, logger, port: await freePort() });
  running.push(server);
  return { server, handlers, logger };
}

type Sent = {
  method?: string;
  path?: string;
  headers?: Record<string, string>;
  body?: string;
  auth?: string | null;
};

function send(port: number, options: Sent = {}): Promise<{ status: number; body: string }> {
  const { method = 'GET', path = '/status', body, auth = `Bearer ${token}` } = options;
  return new Promise((resolve, reject) => {
    const outgoing = request(
      {
        host: NET.host,
        port,
        method,
        path,
        agent: false,
        headers: { ...(auth === null ? {} : { authorization: auth }), ...options.headers },
      },
      (response) => {
        let text = '';
        response.on('data', (chunk: Buffer) => (text += chunk.toString()));
        response.on('end', () => resolve({ status: response.statusCode ?? 0, body: text }));
      },
    );
    outgoing.on('error', reject);
    outgoing.end(body);
  });
}

const post = (port: number, path: string, data: unknown, extra: Sent = {}) =>
  send(port, {
    method: 'POST',
    path,
    body: typeof data === 'string' ? data : JSON.stringify(data),
    ...extra,
  });

describe('routes', () => {
  it('accepts a valid event with 204', async () => {
    const { server, handlers } = await start();
    expect(await post(server.port, '/events', event)).toEqual({ status: 204, body: '' });
    expect(handlers.onEvent).toHaveBeenCalledWith(event);
  });

  it('serves the status', async () => {
    const { server } = await start();
    const reply = await send(server.port);
    expect(reply.status).toBe(200);
    expect(JSON.parse(reply.body)).toEqual(status);
  });

  it('runs a command and returns its reply', async () => {
    const { server, handlers } = await start();
    const reply = await post(server.port, '/command', { cmd: 'quiet', arg: 'on' });
    expect(JSON.parse(reply.body)).toEqual({ ok: true, message: 'done' });
    expect(handlers.onCommand).toHaveBeenCalledWith({ cmd: 'quiet', arg: 'on' });
  });

  it.each([
    ['/events', { ...event, prompt: 'secret' }],
    ['/events', { ...event, kind: 'nope' }],
    ['/events', 'not json'],
    ['/command', { cmd: 'explode' }],
    ['/command', { cmd: 'wake', extra: 1 }],
  ])('rejects bad input on %s', async (path, data) => {
    const { server, handlers } = await start();
    expect((await post(server.port, path, data)).status).toBe(400);
    expect(handlers.onEvent).not.toHaveBeenCalled();
    expect(handlers.onCommand).not.toHaveBeenCalled();
  });

  it('knows its routes and methods', async () => {
    const { server } = await start();
    expect((await send(server.port, { path: '/nope' })).status).toBe(404);
    expect((await send(server.port, { path: '/constructor' })).status).toBe(404);
    expect((await send(server.port, { path: '/events' })).status).toBe(405);
    expect((await post(server.port, '/status', {})).status).toBe(405);
  });

  it('survives a handler that throws', async () => {
    const { server, logger } = await start({
      getStatus: () => {
        throw new Error('boom');
      },
    });
    expect((await send(server.port)).status).toBe(500);
    expect((await send(server.port)).status).toBe(500);
    expect(logger.entries.join()).toContain('boom');
  });
});

describe('guards', () => {
  it.each([null, '', 'Bearer ', `Bearer ${createToken()}`, token, `bearer ${token}x`])(
    'requires the token (%s)',
    async (auth) => {
      const { server, handlers } = await start();
      for (const path of ['/status', '/events', '/command', '/nope']) {
        expect((await send(server.port, { path, auth })).status).toBe(401);
      }
      expect(handlers.getStatus).not.toHaveBeenCalled();
    },
  );

  it('rejects any Origin header, even with the token', async () => {
    const { server } = await start();
    for (const origin of ['https://evil.example', 'null', 'http://127.0.0.1']) {
      expect((await send(server.port, { headers: { origin } })).status).toBe(403);
    }
  });

  it('rejects foreign Host headers', async () => {
    const { server } = await start();
    const withHost = async (host: string) =>
      (await send(server.port, { headers: { host } })).status;
    expect(await withHost('evil.example')).toBe(403);
    expect(await withHost(`127.0.0.1.evil.example:${server.port}`)).toBe(403);
    expect(await withHost(`localhost:${server.port}`)).toBe(200);
  });

  it('caps the body, declared or streamed', async () => {
    const { server, handlers } = await start();
    const big = JSON.stringify({ ...event, project: 'x'.repeat(NET.maxBodyBytes) });
    expect((await post(server.port, '/events', big)).status).toBe(413);
    const chunked = { headers: { 'transfer-encoding': 'chunked' } };
    expect((await post(server.port, '/events', big, chunked)).status).toBe(413);
    expect(handlers.onEvent).not.toHaveBeenCalled();
    expect((await post(server.port, '/events', event)).status).toBe(204);
  });

  it('checks hosts and tokens exactly', () => {
    for (const host of ['127.0.0.1', 'localhost:80', '[::1]:5', 'LOCALHOST']) {
      expect(isLoopbackHost(host)).toBe(true);
    }
    for (const host of [undefined, '', '10.0.0.1', '[::2]', 'localhost.', 'a@localhost']) {
      expect(isLoopbackHost(host)).toBe(false);
    }
    expect(isAuthorized(`Bearer ${token}`, token)).toBe(true);
    expect(isAuthorized(undefined, token)).toBe(false);
    expect(createToken()).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe('ports', () => {
  const handlers: ServerHandlers = {
    onEvent: () => {},
    onCommand: () => ({ ok: true, message: '' }),
    getStatus: () => status,
  };

  it('falls back to a following port when the first is taken', async () => {
    const first = await start();
    const second = await startServer({
      token,
      handlers,
      logger: recordingLogger(),
      port: first.server.port,
    });
    running.push(second);
    expect(second.port).toBeGreaterThan(first.server.port);
    expect(second.port).toBeLessThanOrEqual(first.server.port + NET.portFallbacks);
    expect((await send(second.port)).status).toBe(200);
  });

  it('fails when no port in the range is free', async () => {
    const { server } = await start();
    await expect(
      startServer({
        token,
        handlers,
        logger: recordingLogger(),
        port: server.port,
        fallbacks: 0,
      }),
    ).rejects.toMatchObject({ code: 'EADDRINUSE' });
  });
});

describe('daemon.json', () => {
  const controller = {
    handleEvent: () => {},
    handleCommand: () => ({ ok: true, message: '' }),
    status: () => status,
  };

  it('advertises the daemon and removes the file on stop', async () => {
    const file = join(tempDir(), 'nested', 'daemon.json');
    const port = await freePort();
    const stop = startDaemon(file, controller, recordingLogger(), { port });
    await vi.waitFor(() => expect(existsSync(file)).toBe(true));
    const info = daemonInfoSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
    expect(info.pid).toBe(process.pid);
    expect((await send(info.port, { auth: `Bearer ${info.token}` })).status).toBe(200);
    stop();
    expect(existsSync(file)).toBe(false);
    await vi.waitFor(() =>
      expect(send(info.port, { auth: `Bearer ${info.token}` })).rejects.toThrow(),
    );
  });
});
