// Doctor: are the plugin's files present, built and wired to every event we map?
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import * as z from 'zod/mini';
import { readJson } from '../hook/files';
import { fail, ok, warn, type Check } from './check';

export const HOOK_EVENTS = [
  'SessionStart',
  'SessionEnd',
  'UserPromptSubmit',
  'PreToolUse',
  'PermissionRequest',
  'PostToolUse',
  'PostToolUseFailure',
  'Notification',
  'Stop',
  'StopFailure',
  'SubagentStop',
  'PreCompact',
  'TaskCreated',
  'TaskCompleted',
];

const hooksSchema = z.object({
  hooks: z.record(
    z.string(),
    z.array(
      z.object({
        hooks: z.array(
          z.object({
            type: z.string(),
            command: z.optional(z.string()),
            args: z.optional(z.array(z.string())),
          }),
        ),
      }),
    ),
  ),
});

/** The CLI lives in `<plugin>/dist` or in `<project>/dist`. */
export function findPluginDir(cliDir: string): string | null {
  const candidates = [join(cliDir, '..'), join(cliDir, '..', 'plugin')];
  const manifest = join('.claude-plugin', 'plugin.json');
  return candidates.find((directory) => existsSync(join(directory, manifest))) ?? null;
}

function checkHooks(file: string): Check {
  const parsed = hooksSchema.safeParse(readJson(file));
  if (!parsed.success) return fail(`hooks.json is missing or invalid: ${file}`);
  const missing = HOOK_EVENTS.filter(
    (event) =>
      !parsed.data.hooks[event]?.some((group) =>
        group.hooks.some(
          (hook) =>
            hook.type === 'command' && hook.args?.some((arg) => arg.endsWith('dist/hook.js')),
        ),
      ),
  );
  return missing.length === 0
    ? ok(`hooks.json registers all ${HOOK_EVENTS.length} events`)
    : fail(`hooks.json does not run the hook for: ${missing.join(', ')}`);
}

export function checkPlugin(cliDir: string): Check[] {
  const plugin = findPluginDir(cliDir);
  if (!plugin) return [warn('Plugin folder not found next to this CLI; plugin checks skipped.')];
  const required = (...parts: string[]) => {
    const file = join(plugin, ...parts);
    return existsSync(file)
      ? ok(`${parts.join('/')} is present`)
      : fail(`Missing ${file} (run "npm run build:bridge")`);
  };
  const manifest = readJson(join(plugin, '.claude-plugin', 'plugin.json'));
  const named =
    typeof manifest === 'object' &&
    manifest !== null &&
    'name' in manifest &&
    manifest.name === 'mochi';
  return [
    named ? ok(`Plugin found at ${plugin}`) : fail(`plugin.json in ${plugin} is invalid`),
    checkHooks(join(plugin, 'hooks', 'hooks.json')),
    required('dist', 'hook.js'),
    required('dist', 'cli.js'),
    required('skills', 'pet', 'SKILL.md'),
  ];
}
