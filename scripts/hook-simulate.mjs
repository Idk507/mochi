// Replays fixtures/ through the built hook, the same way Claude Code would run it.
// Usage: node scripts/hook-simulate.mjs [--delay=ms] [name filter]
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const hook = join(root, 'plugin', 'dist', 'hook.js');
const fixtures = join(root, 'fixtures');

if (!existsSync(hook)) {
  console.error('The hook is not built. Run "npm run build:bridge" first.');
  process.exit(1);
}

const args = process.argv.slice(2);
const delayArg = args.find((arg) => arg.startsWith('--delay='));
const delay = delayArg ? Number(delayArg.slice('--delay='.length)) : 400;
const filter = args.find((arg) => !arg.startsWith('--'));
// File names are numbered in a sensible session order.
const names = readdirSync(fixtures)
  .filter((name) => name.endsWith('.json') && (!filter || name.includes(filter)))
  .sort();

// Inside a Claude Code session this variable would replace the fixtures' project name.
const env = { ...process.env };
delete env.CLAUDE_PROJECT_DIR;

function run(payload) {
  return new Promise((resolve) => {
    const started = performance.now();
    const child = spawn(process.execPath, [hook], { env, stdio: ['pipe', 'ignore', 'ignore'] });
    child.stdin.on('error', () => {});
    child.on('close', (code) => resolve({ code, ms: Math.round(performance.now() - started) }));
    child.stdin.end(payload);
  });
}

for (const name of names) {
  const { code, ms } = await run(readFileSync(join(fixtures, name)));
  console.log(`${name}  exit ${code}  ${ms} ms`);
  await sleep(delay);
}
console.log(`Replayed ${names.length} payload(s). Use "mochi status" to see what arrived.`);
