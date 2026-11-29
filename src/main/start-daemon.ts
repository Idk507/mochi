// Starts the HTTP daemon and advertises it in daemon.json. Returns a synchronous stop.
import type { ApprovalRequest } from '../core/chat';
import { APP_VERSION } from '../core/config';
import type { Controller } from './controller';
import { removeDaemonFile, writeDaemonFile } from './daemon-file';
import type { Logger } from './logger';
import { createToken, startServer, type RunningServer, type ServerOptions } from './server';

export function startDaemon(
  file: string,
  controller: Pick<Controller, 'handleEvent' | 'handleCommand' | 'status'>,
  logger: Logger,
  ports: Pick<ServerOptions, 'port' | 'fallbacks'> = {},
  onApproval?: (request: ApprovalRequest) => Promise<boolean>,
): () => void {
  const token = createToken();
  let running: RunningServer | null = null;
  let stopped = false;
  const close = (server: RunningServer): void => {
    server.close().catch((error: unknown) => logger.error('server close failed', error));
  };

  startServer({
    ...ports,
    token,
    logger,
    handlers: {
      onEvent: (event) => controller.handleEvent(event),
      onCommand: (command) => controller.handleCommand(command),
      getStatus: () => controller.status(),
      onApproval,
    },
  })
    .then((server) => {
      if (stopped) return close(server);
      running = server;
      writeDaemonFile(file, { port: server.port, token, pid: process.pid, version: APP_VERSION });
      logger.info('listening', { port: server.port });
    })
    // The pet still works from its own panel and tray without the daemon.
    .catch((error: unknown) => logger.error('daemon failed to start', error));

  return () => {
    stopped = true;
    try {
      removeDaemonFile(file, token);
    } catch (error) {
      logger.error('could not remove daemon.json', error);
    }
    if (running) close(running);
  };
}
