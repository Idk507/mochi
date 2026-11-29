// Command dispatch. Returns the exit code.
import { DaemonError } from './client';
import { parseControl, runControl } from './control';
import { runDoctor } from './doctor';
import { HELP } from './help';
import { EXIT, type Io } from './io';
import { runSimulate } from './simulate';
import { runStart } from './start';
import { runStatus } from './status';
import { runStatusline } from './statusline';

async function dispatch(name: string, args: string[], io: Io): Promise<number> {
  switch (name) {
    case 'help':
    case '--help':
    case '-h':
      io.out(HELP);
      return EXIT.ok;
    case 'start':
      return runStart(io);
    case 'status':
      return runStatus(io);
    case 'doctor':
      return runDoctor(io, args);
    case 'simulate':
      return runSimulate(io, args);
    case 'statusline':
      return runStatusline(io);
    case 'stop':
    case 'wake':
    case 'tuck':
    case 'toggle':
    case 'switch':
    case 'quiet':
    case 'focus':
    case 'set':
    case 'timer':
    case 'wear':
    case 'chat': {
      const parsed = parseControl(name, args);
      if ('command' in parsed) return runControl(io, parsed.command);
      io.err(`Usage: ${parsed.usage}`);
      return EXIT.usage;
    }
    default:
      io.err(`Unknown command "${name}".\n\n${HELP}`);
      return EXIT.usage;
  }
}

export async function run(argv: string[], io: Io): Promise<number> {
  const [name = 'help', ...args] = argv;
  try {
    return await dispatch(name, args, io);
  } catch (error) {
    if (error instanceof DaemonError) io.err(error.message);
    else io.err(`mochi: ${error instanceof Error ? error.message : String(error)}`);
    return EXIT.failed;
  }
}
