// The long deadline is only safe because Claude Code does not wait for those hooks.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HOOK } from '../../src/core/config';
import { limitsFor } from '../../src/hook/limits';
import { ROOT } from './helpers';

type HooksFile = { hooks: Record<string, { hooks: { async?: boolean }[] }[]> };

describe('hook time limits', () => {
  it('keeps the waited-for hook under 150 ms', () => {
    expect(limitsFor('session_end')).toEqual(HOOK.waitedFor);
    expect(HOOK.waitedFor.deadlineMs).toBeLessThanOrEqual(150);
  });

  it.each(['session_start', 'prompt', 'tool_start', 'needs_input', 'turn_done'] as const)(
    'gives background event %s longer',
    (kind) => expect(limitsFor(kind)).toEqual(HOOK.background),
  );

  it('matches hooks.json: SessionEnd is the only hook Claude Code waits for', () => {
    const file = join(ROOT, 'plugin', 'hooks', 'hooks.json');
    const { hooks } = JSON.parse(readFileSync(file, 'utf8')) as HooksFile;
    const waited = Object.entries(hooks)
      .filter(([, groups]) => groups.some((group) => group.hooks.some((hook) => !hook.async)))
      .map(([event]) => event);
    expect(waited).toEqual(['SessionEnd']);
  });
});
