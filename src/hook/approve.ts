// PermissionRequest hook used only by Mochi's own chat sessions: it asks the user and prints
// their answer. Every failure answers "deny".
import { request } from 'node:http';
import { decisionOutput } from '../core/chat';
import { NET } from '../core/config';
import type { DaemonInfo } from '../core/protocol';
import { dataPaths } from '../shared/paths';
import { readDaemonInfo } from './files';
import { readStdin } from './stdin';

const MAX_BYTES = 256 * 1024;
const GIVE_UP_MS = 120_000;

function ask(info: DaemonInfo, body: string): Promise<boolean> {
  return new Promise((resolve) => {
    const outgoing = request(
      {
        host: NET.host,
        port: info.port,
        method: 'POST',
        path: '/approval',
        agent: false,
        headers: {
          authorization: `Bearer ${info.token}`,
          'content-type': 'application/json',
          'content-length': Buffer.byteLength(body),
        },
      },
      (response) => {
        let text = '';
        response.setEncoding('utf8').on('data', (chunk: string) => (text += chunk));
        response.on('end', () => resolve(response.statusCode === 200 && /"allow":true/.test(text)));
      },
    );
    outgoing.on('error', () => resolve(false));
    outgoing.end(body);
  });
}

async function decide(): Promise<boolean> {
  const raw = await readStdin(process.stdin, MAX_BYTES);
  const info = readDaemonInfo(dataPaths().daemon);
  if (raw === null || !info) return false;
  const payload = JSON.parse(raw) as Record<string, unknown>;
  const body = JSON.stringify({
    sessionId: payload['session_id'],
    tool: payload['tool_name'],
    input: payload['tool_input'] ?? null,
  });
  // Too large to show in full means it cannot be approved.
  if (Buffer.byteLength(body) > MAX_BYTES) return false;
  return ask(info, body);
}

function answer(allow: boolean): void {
  process.stdout.write(decisionOutput(allow), () => process.exit(0));
}

setTimeout(() => answer(false), GIVE_UP_MS);
decide().then(answer, () => answer(false));
