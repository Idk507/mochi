// Small synchronous rotating logger. Tokens are redacted; callers pass derived fields only.
import { appendFileSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { LOG } from '../core/config';

export type LogFields = Record<string, string | number | boolean | undefined>;

export type Logger = {
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, error?: unknown): void;
};

export const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };

export function redact(text: string): string {
  return text
    .replace(/Bearer\s+[^\s"',}]+/gi, 'Bearer [redacted]')
    .replace(/[a-f0-9]{64}/gi, '[redacted]');
}

function describe(error: unknown): string {
  if (error === undefined) return '';
  if (error instanceof Error) return error.stack ?? `${error.name}: ${error.message}`;
  return String(error);
}

function formatFields(fields: LogFields): string {
  return Object.entries(fields)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
    .join(' ');
}

function rotate(file: string, files: number): void {
  rmSync(`${file}.${files - 1}`, { force: true });
  for (let index = files - 2; index >= 0; index -= 1) {
    const from = index === 0 ? file : `${file}.${index}`;
    try {
      renameSync(from, `${file}.${index + 1}`);
    } catch {
      // That generation does not exist yet.
    }
  }
}

function sizeOf(file: string): number {
  try {
    return statSync(file).size;
  } catch {
    return 0;
  }
}

export function createFileLogger(
  file: string,
  limits: { maxBytes: number; files: number } = LOG,
): Logger {
  const write = (level: string, message: string, detail: string): void => {
    // One entry per line, so outside text cannot forge entries.
    const body = redact(`${message} ${detail}`.trim()).replace(/[\r\n]+\s*/g, ' | ');
    const line = `${new Date().toISOString()} ${level} ${body}\n`;
    try {
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      const size = sizeOf(file);
      if (size > 0 && size + Buffer.byteLength(line) > limits.maxBytes) rotate(file, limits.files);
      appendFileSync(file, line, { mode: 0o600 });
    } catch {
      // Logging must never take the app down.
    }
  };
  return {
    info: (message, fields = {}) => write('INFO', message, formatFields(fields)),
    warn: (message, fields = {}) => write('WARN', message, formatFields(fields)),
    error: (message, error) => write('ERROR', message, describe(error)),
  };
}
