// Hook entry point. Golden rules: print nothing, always exit 0, never slow Claude Code down.
import { HOOK } from '../core/config';
import type { PetEvent } from '../core/events';
import { dataPaths } from '../shared/paths';
import { autoStart } from './autostart';
import { fromCodex } from './codex';
import { postEvent } from './deliver';
import { readDaemonInfo } from './files';
import { limitsFor, type Limits } from './limits';
import { normalize } from './normalize';
import { readStdin } from './stdin';

/** Time kept back after the POST so a failed delivery can still start the app. */
const SPAWN_RESERVE_MS = 25;
const MIN_POST_MS = 10;

const quit = () => process.exit(0);
const remainingMs = (limits: Limits) => limits.deadlineMs - process.uptime() * 1000;

let watchdog: NodeJS.Timeout | undefined;
/** (Re)arms the hard deadline. It exits the process whatever is still running. */
function arm(limits: Limits): void {
  clearTimeout(watchdog);
  watchdog = setTimeout(quit, Math.max(0, remainingMs(limits)));
}

async function send(event: PetEvent): Promise<void> {
  const limits = limitsFor(event.kind);
  arm(limits);
  const paths = dataPaths();
  const info = readDaemonInfo(paths.daemon);
  if (info) {
    const budget = Math.max(MIN_POST_MS, remainingMs(limits) - SPAWN_RESERVE_MS);
    const result = await postEvent(info, event, Math.min(limits.postTimeoutMs, budget));
    if (result !== 'unreachable') return;
  }
  // A closing session is no reason to open the pet.
  if (event.kind !== 'session_end') autoStart(paths, Date.now());
}

async function main(): Promise<void> {
  const ts = Math.round(Date.now() - process.uptime() * 1000);
  if (process.stdin.isTTY) return;
  const raw = await readStdin(process.stdin, HOOK.maxStdinBytes);
  if (raw === null) return;
  const input: unknown = JSON.parse(raw);
  // `plugin/hooks/codex.json` passes `codex`. Codex sets no project folder, so `cwd` names it.
  const event =
    process.argv[2] === 'codex'
      ? normalize(fromCodex(input, process.platform), { ts })
      : normalize(input, { ts, projectDir: process.env['CLAUDE_PROJECT_DIR'] });
  if (event) await send(event);
}

process.on('uncaughtException', quit);
process.on('unhandledRejection', quit);
process.removeAllListeners('warning');
// The event is unknown until stdin is read, so start with the longer limit.
arm(HOOK.background);
main().then(quit, quit);
