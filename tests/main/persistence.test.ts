import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STATE_SCHEMA_VERSION, type StateFile } from '../../src/core/persisted';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { writeJsonAtomic } from '../../src/main/atomic-write';
import { removeDaemonFile, writeDaemonFile } from '../../src/main/daemon-file';
import { createFileLogger, redact } from '../../src/main/logger';
import { createStateStore, migrateState } from '../../src/main/persistence';
import { recordingLogger, tempDir } from './helpers';

const state = (userName = 'Ada'): StateFile => ({
  schemaVersion: STATE_SCHEMA_VERSION,
  settings: { ...DEFAULT_SETTINGS, userName },
  brain: null,
});

function setup(options: Partial<Parameters<typeof createStateStore>[1]> = {}) {
  const dir = tempDir();
  const file = join(dir, 'state.json');
  const logger = recordingLogger();
  return { dir, file, logger, store: createStateStore(file, { logger, ...options }) };
}

afterEach(() => vi.useRealTimers());

describe('state store', () => {
  it('starts empty without a file', () => {
    const { store, logger } = setup();
    expect(store.load()).toBeNull();
    expect(logger.entries).toEqual([]);
  });

  it('saves after the debounce, using the latest snapshot', () => {
    vi.useFakeTimers();
    const { store, file } = setup({ debounceMs: 100 });
    store.scheduleSave(() => state('first'));
    vi.advanceTimersByTime(60);
    store.scheduleSave(() => state('second'));
    expect(existsSync(file)).toBe(false);
    // A second request does not push the deadline back.
    vi.advanceTimersByTime(40);
    expect(JSON.parse(readFileSync(file, 'utf8')).settings.userName).toBe('second');
    expect(store.load()).toEqual(state('second'));
  });

  it('flushes at once and leaves no temp files', () => {
    const { store, dir } = setup();
    store.scheduleSave(() => state());
    store.flush();
    store.flush();
    expect(readdirSync(dir)).toEqual(['state.json']);
  });

  it.each([
    ['broken JSON', '{"schemaVersion": 1,'],
    ['the wrong shape', '{"schemaVersion":1,"settings":{}}'],
    ['a newer version', JSON.stringify({ ...state(), schemaVersion: 99 })],
  ])('backs up a file with %s', (_name, content) => {
    const { store, file, dir, logger } = setup();
    writeFileSync(file, content);
    expect(store.load()).toBeNull();
    const [backup] = readdirSync(dir);
    expect(backup).toMatch(/^state\.json\.corrupt-\d+$/);
    expect(readFileSync(join(dir, backup!), 'utf8')).toBe(content);
    expect(logger.entries.join()).toContain('state file unusable');
  });

  it('never overwrites a file it could not read', () => {
    const { store, file } = setup();
    mkdirSync(file); // reading a folder fails with something other than "not found"
    expect(store.load()).toBeNull();
    store.scheduleSave(() => state());
    store.flush();
    expect(statSync(file).isDirectory()).toBe(true);
  });

  it('refuses to write state that would not load again', () => {
    const { store, file, logger } = setup();
    store.scheduleSave(() => ({ ...state(), settings: { ...DEFAULT_SETTINGS, scale: NaN } }));
    store.flush();
    expect(existsSync(file)).toBe(false);
    expect(logger.entries.join()).toContain('refusing to save');
  });

  it('logs a failed write and keeps going', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'blocker'), '');
    const logger = recordingLogger();
    const store = createStateStore(join(dir, 'blocker', 'state.json'), { logger });
    store.scheduleSave(() => state());
    expect(() => store.flush()).not.toThrow();
    expect(logger.entries.join()).toContain('could not save state');
  });

  it('migrates older versions before validating', () => {
    const migrations = {
      0: (old: Record<string, unknown>) => ({ ...old, schemaVersion: 1, brain: null }),
    };
    const { store, file } = setup({ migrations });
    writeFileSync(file, JSON.stringify({ schemaVersion: 0, settings: state().settings }));
    expect(store.load()).toEqual(state());
  });

  it('stops migrating when a step makes no progress', () => {
    const stuck = { 0: (old: Record<string, unknown>) => old };
    expect(migrateState({ schemaVersion: 0 }, stuck)).toEqual({ schemaVersion: 0 });
    expect(migrateState('junk', stuck)).toBe('junk');
  });
});

describe('atomic files', () => {
  it.skipIf(process.platform === 'win32')('creates private files', () => {
    const file = join(tempDir(), 'secret.json');
    writeJsonAtomic(file, { a: 1 });
    expect(statSync(file).mode & 0o777).toBe(0o600);
  });

  it('only removes its own daemon.json', () => {
    const file = join(tempDir(), 'daemon.json');
    const info = { port: 1234, token: 'a'.repeat(64), pid: 1, version: '1.0.0' };
    writeDaemonFile(file, info);
    removeDaemonFile(file, 'b'.repeat(64));
    expect(existsSync(file)).toBe(true);
    removeDaemonFile(file, info.token);
    expect(existsSync(file)).toBe(false);
    expect(() => removeDaemonFile(file, info.token)).not.toThrow();
  });
});

describe('logger', () => {
  const token = 'f0'.repeat(32);

  it('never writes tokens', () => {
    const file = join(tempDir(), 'logs', 'mochi.log');
    const logger = createFileLogger(file);
    logger.info(`token ${token}`, { header: `Bearer ${token}` });
    logger.error('failed', new Error(`Authorization: Bearer abc123 ${token}`));
    const text = readFileSync(file, 'utf8');
    expect(text).not.toContain(token);
    expect(text).not.toContain('abc123');
    expect(redact('Bearer xyz')).toBe('Bearer [redacted]');
  });

  it('keeps each entry on one line', () => {
    const file = join(tempDir(), 'mochi.log');
    createFileLogger(file).info('event', { project: 'a\nERROR forged' });
    createFileLogger(file).warn('multi\r\nline');
    expect(readFileSync(file, 'utf8').trimEnd().split('\n')).toHaveLength(2);
  });

  it('rotates and keeps a fixed number of files', () => {
    const dir = tempDir();
    const logger = createFileLogger(join(dir, 'mochi.log'), { maxBytes: 200, files: 3 });
    for (let index = 0; index < 30; index += 1) logger.info(`entry ${index} ${'x'.repeat(60)}`);
    expect(readdirSync(dir).sort()).toEqual(['mochi.log', 'mochi.log.1', 'mochi.log.2']);
    expect(readFileSync(join(dir, 'mochi.log'), 'utf8')).toContain('entry 29');
    expect(statSync(join(dir, 'mochi.log.1')).size).toBeLessThanOrEqual(200);
  });

  it('swallows write failures', () => {
    const dir = tempDir();
    writeFileSync(join(dir, 'blocker'), '');
    const logger = createFileLogger(join(dir, 'blocker', 'mochi.log'));
    expect(() => logger.info('hello')).not.toThrow();
  });
});
