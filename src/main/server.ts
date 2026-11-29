// The local daemon: loopback-only HTTP with a bearer token. Plain Node, no Electron.
import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { approvalRequestSchema, type ApprovalRequest } from '../core/chat';
import { NET } from '../core/config';
import { petEventSchema, type PetEvent } from '../core/events';
import { commandSchema, type Command, type CommandResponse } from '../core/protocol';
import type { StatusResponse } from '../core/protocol';
import { errorCode } from './atomic-write';
import { MAIN } from './constants';
import { isAuthorized, isLoopbackHost, readBody, reject, sendJson } from './http';
import type { Logger } from './logger';

export type ServerHandlers = {
  onEvent(event: PetEvent): void;
  onCommand(command: Command): CommandResponse;
  getStatus(): StatusResponse;
  /** Asks the user about a chat session's tool. Absent means every request is refused. */
  onApproval?(request: ApprovalRequest): Promise<boolean>;
};

export type ServerOptions = {
  token: string;
  handlers: ServerHandlers;
  logger: Logger;
  port?: number;
  fallbacks?: number;
};

export type RunningServer = { port: number; close(): Promise<void> };

export const createToken = (): string => randomBytes(32).toString('hex');

const ROUTES: Record<string, string> = {
  '/status': 'GET',
  '/events': 'POST',
  '/command': 'POST',
  '/approval': 'POST',
};

/** Approvals carry the whole tool input, so the user can see all of it. */
const APPROVAL_BYTES = 256 * 1024;

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

async function handle(
  request: IncomingMessage,
  response: ServerResponse,
  { token, handlers }: ServerOptions,
): Promise<void> {
  if (!isLoopbackHost(request.headers.host)) return reject(request, response, 403, 'bad host');
  // Browsers always send Origin on cross-site requests; our clients never do.
  if (request.headers.origin !== undefined) return reject(request, response, 403, 'no browsers');
  if (!isAuthorized(request.headers.authorization, token)) {
    return reject(request, response, 401, 'unauthorized');
  }
  const path = (request.url ?? '').split('?')[0] ?? '';
  const method = Object.hasOwn(ROUTES, path) ? ROUTES[path] : undefined;
  if (method === undefined) return reject(request, response, 404, 'not found');
  if (request.method !== method) return reject(request, response, 405, 'method not allowed');
  if (path === '/status') {
    request.resume();
    return sendJson(response, 200, handlers.getStatus());
  }

  const limit = path === '/approval' ? APPROVAL_BYTES : NET.maxBodyBytes;
  const body = await readBody(request, limit);
  if (!body.ok) return reject(request, response, body.status, 'bad body');
  const data = parseJson(body.text);
  if (path === '/events') {
    const event = petEventSchema.safeParse(data);
    if (!event.success) return sendJson(response, 400, { ok: false, message: 'invalid event' });
    handlers.onEvent(event.data);
    return sendJson(response, 204);
  }
  if (path === '/approval') {
    const asked = approvalRequestSchema.safeParse(data);
    if (!asked.success) return sendJson(response, 400, { ok: false, message: 'invalid request' });
    const allow = (await handlers.onApproval?.(asked.data)) ?? false;
    return sendJson(response, 200, { allow });
  }
  const command = commandSchema.safeParse(data);
  if (!command.success) return sendJson(response, 400, { ok: false, message: 'invalid command' });
  sendJson(response, 200, handlers.onCommand(command.data));
}

function listen(server: Server, port: number): Promise<void> {
  return new Promise((resolve, rejectListen) => {
    const onError = (error: Error): void => {
      server.off('listening', onListening);
      rejectListen(error);
    };
    const onListening = (): void => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen({ port, host: NET.host, exclusive: true });
  });
}

/** Tries the preferred port, then the next `fallbacks` ports. */
export async function startServer(options: ServerOptions): Promise<RunningServer> {
  const { logger, port = NET.defaultPort, fallbacks = NET.portFallbacks } = options;
  const server = createServer((request, response) => {
    handle(request, response, options).catch((error: unknown) => {
      logger.error('request failed', error);
      sendJson(response, 500, { ok: false, message: 'internal error' });
    });
  });
  server.requestTimeout = MAIN.requestTimeoutMs;
  server.headersTimeout = MAIN.requestTimeoutMs;

  let lastError: unknown = new Error('no port to try');
  for (let candidate = port; candidate <= port + fallbacks; candidate += 1) {
    try {
      await listen(server, candidate);
      server.on('error', (error) => logger.error('server error', error));
      return {
        port: candidate,
        close: () =>
          new Promise<void>((resolve) => {
            server.close(() => resolve());
            server.closeAllConnections();
          }),
      };
    } catch (error) {
      lastError = error;
      const code = errorCode(error);
      if (code !== 'EADDRINUSE' && code !== 'EACCES') break;
    }
  }
  throw lastError;
}
