// Linux runs through X11 / XWayland: Wayland forbids self-positioning and always-on-top.
const PLATFORM_FLAG = '--ozone-platform';

/** Switches to append before the app is ready. Nothing without an X server to talk to. */
export function linuxSwitches(env: NodeJS.ProcessEnv): [name: string, value?: string][] {
  const transparent: [string] = ['enable-transparent-visuals'];
  return env['DISPLAY'] ? [['ozone-platform', 'x11'], transparent] : [transparent];
}

/** Set on the replacement process, so there can never be a restart loop. */
export const RESTARTED_ENV = 'MOCHI_X11_RESTARTED';

/**
 * Electron may pick the display backend before this script runs, so on a Wayland
 * session the app restarts itself once with the flag on its command line.
 * Returns the new arguments, or null when no restart is needed.
 */
export function waylandRestartArgs(argv: string[], env: NodeJS.ProcessEnv): string[] | null {
  const wayland = Boolean(env['WAYLAND_DISPLAY']) || env['XDG_SESSION_TYPE'] === 'wayland';
  // The dev server is tied to this process, so development is left alone.
  if (!wayland || !env['DISPLAY'] || env['ELECTRON_RENDERER_URL']) return null;
  if (env[RESTARTED_ENV] || argv.some((arg) => arg.startsWith(PLATFORM_FLAG))) return null;
  return [...argv.slice(1), `${PLATFORM_FLAG}=x11`];
}
