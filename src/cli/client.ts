// HTTP client for the running app. Responses are validated like any other external input.
import { request } from 'node:http';
import * as z from 'zod/mini';
import { NET } from '../core/config';
import type { PetEvent } from '../core/events';
import type { Command, CommandResponse, DaemonInfo } from '../core/protocol';
import { readDaemonInfo } from '../hook/files';
import { dataPaths } from '../shared/paths';

export const REQUEST_TIMEOUT_MS = 5000;

export type DaemonProblem = 'offline' | 'unauthorized' | 'bad-response';

export class DaemonError extends Error {
  constructor(
    readonly reason: DaemonProblem,
    message: string,
  ) {
    super(message);
    this.name = 'DaemonError';
  }
}

const offline = () =>
  new DaemonError('offline', 'Mochi is not running. Start it with "mochi start".');
const garbled = () =>
  new DaemonError('bad-response', 'Mochi answered with something unexpected. Restart the app.');

const statusSchema = z.object({
  version: z.string(),
  visible: z.boolean(),
  quiet: z.boolean(),
  focus: z.boolean(),
  petId: z.string(),
  pets: z.array(z.object({ id: z.string(), name: z.string(), builtIn: z.boolean() })),
  emotion: z.string(),
  bond: z.object({ value: z.number(), levelName: z.string() }),
  streakDays: z.number(),
  sessions: z.array(
    z.object({
      sessionId: z.string(),
      project: z.string(),
      activity: z.string(),
      tool: z.nullable(z.string()),
    }),
  ),
});
const responseSchema = z.object({ ok: z.boolean(), message: z.string() });

export type Status = z.infer<typeof statusSchema>;

type Reply = { status: number; body: string; port: number };

function call(info: DaemonInfo, path: string, body: unknown, timeoutMs: number): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const outgoing = request({
      host: NET.host,
      port: info.port,
      path,
      method: payload === undefined ? 'GET' : 'POST',
      agent: false,
      headers: {
        authorization: `Bearer ${info.token}`,
        ...(payload === undefined
          ? {}
          : { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) }),
      },
    });
    const fail = () => {
      clearTimeout(timer);
      outgoing.destroy();
      reject(offline());
    };
    const timer = setTimeout(fail, timeoutMs);
    outgoing.on('error', fail);
    outgoing.on('response', (response) => {
      const chunks: Buffer[] = [];
      response.on('data', (chunk: Buffer) => chunks.push(chunk));
      response.on('error', fail);
      response.on('end', () => {
        clearTimeout(timer);
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({ status: response.statusCode ?? 0, body: text, port: info.port });
      });
    });
    outgoing.end(payload);
  });
}

async function exchange(
  env: NodeJS.ProcessEnv,
  path: string,
  body: unknown,
  timeoutMs: number,
): Promise<Reply> {
  const info = readDaemonInfo(dataPaths(env).daemon);
  if (!info) throw offline();
  const reply = await call(info, path, body, timeoutMs);
  if (reply.status === 401 || reply.status === 403) {
    throw new DaemonError('unauthorized', 'Mochi rejected the access token. Restart the app.');
  }
  return reply;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function getStatus(
  env: NodeJS.ProcessEnv,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<Status & { port: number }> {
  const reply = await exchange(env, '/status', undefined, timeoutMs);
  const parsed = statusSchema.safeParse(parseJson(reply.body));
  if (reply.status !== 200 || !parsed.success) throw garbled();
  return { ...parsed.data, port: reply.port };
}

export async function sendCommand(
  env: NodeJS.ProcessEnv,
  command: Command,
): Promise<CommandResponse> {
  const reply = await exchange(env, '/command', command, REQUEST_TIMEOUT_MS);
  const parsed = responseSchema.safeParse(parseJson(reply.body));
  if (!parsed.success) throw garbled();
  return parsed.data;
}

export async function sendEvent(env: NodeJS.ProcessEnv, event: PetEvent): Promise<void> {
  const reply = await exchange(env, '/events', event, REQUEST_TIMEOUT_MS);
  if (reply.status !== 204) {
    throw new DaemonError('bad-response', `Mochi refused the event (HTTP ${reply.status}).`);
  }
}
