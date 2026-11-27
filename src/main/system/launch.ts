// How to start this app again, for the hook, the CLI and login items.
import { launchInfoSchema, type LaunchInfo } from '../../core/protocol';
import { writeJsonAtomic } from '../atomic-write';

export type LaunchEnvironment = {
  isPackaged: boolean;
  execPath: string;
  appPath: string;
  /** Set by the AppImage runtime to the .AppImage file itself. */
  appImage: string | undefined;
};

/**
 * `APPIMAGE` is inherited by child processes (a terminal that is itself an AppImage sets it), so
 * it only counts when this executable really runs from that image's mount.
 */
export function ownAppImage(
  env: NodeJS.ProcessEnv,
  execPath: string,
  isPackaged: boolean,
): string | undefined {
  const image = env['APPIMAGE'];
  const mount = env['APPDIR'];
  return isPackaged && image && mount && execPath.startsWith(mount) ? image : undefined;
}

export function buildLaunchInfo(env: LaunchEnvironment, autoStart: boolean): LaunchInfo {
  if (!env.isPackaged) return { command: env.execPath, args: [env.appPath], autoStart };
  // An AppImage's execPath is inside a temporary mount that disappears on exit.
  return { command: env.appImage || env.execPath, args: [], autoStart };
}

export function writeLaunchFile(file: string, info: LaunchInfo): void {
  writeJsonAtomic(file, launchInfoSchema.parse(info));
}
