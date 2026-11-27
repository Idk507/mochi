// `mochi` entry point.
import { run } from './run';

void run(process.argv.slice(2), {
  out: (text) => process.stdout.write(`${text}\n`),
  err: (text) => process.stderr.write(`${text}\n`),
  env: process.env,
  cliDir: __dirname,
  stdin: process.stdin,
}).then((code) => {
  process.exitCode = code;
});
