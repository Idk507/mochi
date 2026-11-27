// state.json: migrate, validate, back up what cannot be read, and save with a debounce.
import { readFileSync, renameSync } from 'node:fs';
import { UI } from '../core/config';
import { STATE_SCHEMA_VERSION, stateFileSchema, type StateFile } from '../core/persisted';
import { errorCode, writeJsonAtomic } from './atomic-write';
import type { Logger } from './logger';

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Keyed by the version a step upgrades *from*. Add one whenever the shape changes. */
export const MIGRATIONS: Readonly<Record<number, Migration>> = {};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export function migrateState(data: unknown, migrations = MIGRATIONS): unknown {
  let current = data;
  while (isRecord(current)) {
    const version = current['schemaVersion'];
    if (typeof version !== 'number' || version >= STATE_SCHEMA_VERSION) break;
    const step = migrations[version];
    if (!step) break;
    const next = step(current);
    const nextVersion = next['schemaVersion'];
    if (typeof nextVersion !== 'number' || nextVersion <= version) break;
    current = next;
  }
  return current;
}

export type StateStore = {
  load(): StateFile | null;
  /** The snapshot is taken when the write happens. */
  scheduleSave(snapshot: () => StateFile): void;
  flush(): void;
};

export type StoreOptions = {
  logger: Logger;
  debounceMs?: number;
  migrations?: Readonly<Record<number, Migration>>;
};

export function createStateStore(file: string, options: StoreOptions): StateStore {
  const { logger, debounceMs = UI.saveDebounceMs, migrations = MIGRATIONS } = options;
  let pending: (() => StateFile) | null = null;
  let timer: NodeJS.Timeout | null = null;
  /** Set when an existing file could neither be read nor moved aside: never overwrite it. */
  let blocked = false;

  const backUp = (reason: unknown): void => {
    const backup = `${file}.corrupt-${Date.now()}`;
    try {
      renameSync(file, backup);
      logger.error(`state file unusable, kept as ${backup}`, reason);
    } catch (error) {
      blocked = true;
      logger.error('state file unusable and cannot be backed up; not saving', error);
    }
  };

  const flush = (): void => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (!pending || blocked) return;
    try {
      const checked = stateFileSchema.safeParse(pending());
      if (!checked.success) {
        logger.error('refusing to save invalid state', checked.error.message);
      } else {
        writeJsonAtomic(file, checked.data);
      }
      pending = null;
    } catch (error) {
      logger.error('could not save state', error);
    }
  };

  return {
    load() {
      let text: string;
      try {
        text = readFileSync(file, 'utf8');
      } catch (error) {
        if (errorCode(error) !== 'ENOENT') {
          blocked = true;
          logger.error('cannot read state file; not saving', error);
        }
        return null;
      }
      try {
        const parsed = stateFileSchema.safeParse(migrateState(JSON.parse(text), migrations));
        if (parsed.success) return parsed.data;
        backUp(parsed.error.message);
      } catch (error) {
        backUp(error);
      }
      return null;
    },
    scheduleSave(snapshot) {
      pending = snapshot;
      // Not restarted on each call, so a busy session cannot postpone saving forever.
      timer ??= setTimeout(flush, debounceMs);
    },
    flush,
  };
}
