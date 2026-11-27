// Debug aid: MOCHI_SCREENSHOT=<file.png> captures the window once, then quits.
import { resolve } from 'node:path';
import { writeFileAtomic } from './atomic-write';
import { MAIN } from './constants';
import type { Logger } from './logger';

export type ScreenshotOptions = {
  env: NodeJS.ProcessEnv;
  capture(): Promise<Uint8Array>;
  quit(): void;
  logger: Logger;
};

/** Does nothing unless the variable is set. */
export function scheduleScreenshot({ env, capture, quit, logger }: ScreenshotOptions): boolean {
  const file = env['MOCHI_SCREENSHOT'];
  if (!file) return false;
  const requested = Number(env['MOCHI_SCREENSHOT_DELAY'] || MAIN.screenshotDelayMs);
  const delay = Number.isFinite(requested) && requested >= 0 ? requested : MAIN.screenshotDelayMs;
  setTimeout(() => {
    capture()
      .then((png) => writeFileAtomic(resolve(file), png, 0o644))
      .catch((error: unknown) => logger.error('screenshot failed', error))
      .finally(quit);
  }, delay);
  return true;
}
