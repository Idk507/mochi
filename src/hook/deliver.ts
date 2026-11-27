// Fire-and-forget POST /events with a hard timeout.
import { request } from 'node:http';
import { NET } from '../core/config';
import type { PetEvent } from '../core/events';
import type { DaemonInfo } from '../core/protocol';

/** `unreachable` means no connection was made, so the app is probably not running. */
export type Delivery = 'delivered' | 'rejected' | 'unreachable';

export function postEvent(info: DaemonInfo, event: PetEvent, timeoutMs: number): Promise<Delivery> {
  return new Promise((resolve) => {
    let connected = false;
    const body = JSON.stringify(event);
    const outgoing = request({
      host: NET.host,
      port: info.port,
      method: 'POST',
      path: '/events',
      agent: false,
      headers: {
        authorization: `Bearer ${info.token}`,
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
      },
    });
    const finish = (result: Delivery) => {
      clearTimeout(timer);
      resolve(result);
      outgoing.destroy();
    };
    const failed = () => finish(connected ? 'rejected' : 'unreachable');
    const timer = setTimeout(failed, timeoutMs);
    outgoing.on('socket', (socket) => socket.once('connect', () => (connected = true)));
    outgoing.on('error', failed);
    outgoing.on('response', (response) => {
      finish(response.statusCode === 204 ? 'delivered' : 'rejected');
    });
    outgoing.end(body);
  });
}
