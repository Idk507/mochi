// Bundles the real hook into a temp folder and runs it as a process.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { build } from 'esbuild';
import { ROOT } from './helpers';

export type Result = { code: number | null; stdout: string; stderr: string; ms: number };

export async function bundleHook(directory: string): Promise<string> {
  const outfile = join(directory, 'hook.js');
  await build({
    entryPoints: [join(ROOT, 'src', 'hook', 'index.ts')],
    outfile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
  });
  return outfile;
}

/** `input: null` leaves stdin open. */
export function runHook(
  hook: string,
  home: string,
  input: string | Buffer | null,
  args: string[] = [],
) {
  return new Promise<Result>((resolve, reject) => {
    const env: NodeJS.ProcessEnv = { ...process.env, MOCHI_HOME: home };
    delete env['CLAUDE_PROJECT_DIR'];
    const started = performance.now();
    const child = spawn(process.execPath, [hook, ...args], { env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.stdin.on('error', () => {});
    child.on('error', reject);
    child.on('close', (code) => {
      const ms = Math.round(performance.now() - started);
      resolve({ code, stdout, stderr, ms });
    });
    if (input !== null) child.stdin.end(input);
  });
}
