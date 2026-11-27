// Everything the CLI touches outside itself, passed in so commands can be tested.
import type { Readable } from 'node:stream';

export type Io = {
  out: (text: string) => void;
  err: (text: string) => void;
  env: NodeJS.ProcessEnv;
  /** Folder that holds the running cli.js. */
  cliDir: string;
  stdin: Readable & { isTTY?: boolean };
};

export const EXIT = { ok: 0, failed: 1, usage: 2 } as const;
