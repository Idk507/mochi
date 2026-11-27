// Shared test support: temp data folders, a fake app and fixture loading.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const ROOT = join(__dirname, '..', '..');
export const FIXTURES = join(ROOT, 'fixtures');
export const TOKEN = 'ab'.repeat(32);

export const fixtureNames = () => readdirSync(FIXTURES).filter((name) => name.endsWith('.json'));

export function fixture(name: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(FIXTURES, name), 'utf8')) as Record<string, unknown>;
}

export const tempDir = (label: string) => mkdtempSync(join(tmpdir(), `mochi-${label}-`));

export const removeDir = (dir: string) =>
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });

export function writeDaemon(home: string, port: number): void {
  const info = { port, token: TOKEN, pid: process.pid, version: '1.0.0' };
  writeFileSync(join(home, 'daemon.json'), JSON.stringify(info));
}

export type Received = { method: string; url: string; auth: string; body: unknown };
export type Reply = { status: number; body?: unknown };

export type FakeDaemon = { port: number; requests: Received[]; close: () => Promise<void> };

const read = (request: IncomingMessage) =>
  new Promise<string>((resolve) => {
    let text = '';
    request.on('data', (chunk: Buffer) => (text += chunk.toString()));
    request.on('end', () => resolve(text));
  });

export async function fakeDaemon(
  reply: (received: Received) => Reply = () => ({ status: 204 }),
): Promise<FakeDaemon> {
  const requests: Received[] = [];
  const server: Server = createServer((request, response) => {
    void read(request).then((text) => {
      const received = {
        method: request.method ?? '',
        url: request.url ?? '',
        auth: request.headers.authorization ?? '',
        body: text ? (JSON.parse(text) as unknown) : undefined,
      };
      requests.push(received);
      const { status, body } = reply(received);
      response.writeHead(status);
      response.end(body === undefined ? undefined : JSON.stringify(body));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (address === null || typeof address === 'string') throw new Error('no port');
  return {
    port: address.port,
    requests,
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
}

/** A port that nothing listens on. */
export async function deadPort(): Promise<number> {
  const daemon = await fakeDaemon();
  await daemon.close();
  return daemon.port;
}
