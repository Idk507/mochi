// Reads all of stdin with a size cap. Oversized input is drained (not kept) and dropped.
import type { Readable } from 'node:stream';

export function readStdin(stream: Readable, maxBytes: number): Promise<string | null> {
  return new Promise((resolve) => {
    let chunks: Buffer[] = [];
    let size = 0;
    stream.on('data', (chunk: Buffer | string) => {
      const buffer = Buffer.from(chunk);
      size += buffer.length;
      if (size > maxBytes) chunks = [];
      else chunks.push(buffer);
    });
    stream.on('end', () =>
      resolve(size > maxBytes ? null : Buffer.concat(chunks).toString('utf8')),
    );
    stream.on('error', () => resolve(null));
  });
}
