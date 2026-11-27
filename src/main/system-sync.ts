// Keeps launch.json and the login item in step with the settings.
import { app } from 'electron';
import type { Settings } from '../core/settings';
import type { Logger } from './logger';
import {
  buildLaunchInfo,
  ownAppImage,
  writeLaunchFile,
  type LaunchEnvironment,
} from './system/launch';
import { applyLoginItem } from './system/login-item';

export type SystemSync = (next: Settings, previous: Settings | null) => void;

export function createSystemSync(launchFile: string, appRoot: string, logger: Logger): SystemSync {
  const environment: LaunchEnvironment = {
    isPackaged: app.isPackaged,
    execPath: process.execPath,
    appPath: appRoot,
    appImage: ownAppImage(process.env, process.execPath, app.isPackaged),
  };
  const attempt = (what: string, work: () => void): void => {
    try {
      work();
    } catch (error) {
      logger.error(`${what} failed`, error);
    }
  };
  return (next, previous) => {
    const launch = buildLaunchInfo(environment, next.autoStart);
    if (!previous || previous.autoStart !== next.autoStart) {
      attempt('writing launch.json', () => writeLaunchFile(launchFile, launch));
    }
    // At startup an enabled entry is refreshed in case the app moved; a disabled one is
    // left alone.
    const changed = previous ? previous.launchAtLogin !== next.launchAtLogin : next.launchAtLogin;
    if (changed) {
      attempt('login item', () =>
        applyLoginItem(next.launchAtLogin, { platform: process.platform, app, launch }),
      );
    }
  };
}
