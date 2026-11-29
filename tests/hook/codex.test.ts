// The same pet, fed by Codex (D15). Payload shapes as captured from Codex 0.171.
import { describe, expect, it } from 'vitest';
import { readOutcome } from '../../src/core/emotion/outcome';
import { petEventSchema } from '../../src/core/events';
import { fromCodex, patchedFile } from '../../src/hook/codex';
import { normalize } from '../../src/hook/normalize';
import * as help from './helpers';
import { bundleHook, runHook } from './runHook';

const SECRET = 'zzSECRETzz';
const base = {
  session_id: '01a227c4-0f07-7e63-9fde-ba17a8d6c6a6',
  turn_id: 't',
  transcript_path: `C:\\${SECRET}\\rollout.jsonl`,
  cwd: 'C:\\code\\demo-app',
  model: 'gpt-5.5',
  permission_mode: 'default',
};
const tool = (event: string, name: string, input: unknown, response?: unknown) => ({
  ...base,
  hook_event_name: event,
  tool_name: name,
  tool_input: input,
  tool_use_id: 'c1',
  ...(response === undefined ? {} : { tool_response: response }),
});
const run = (payload: unknown, platform: NodeJS.Platform = 'win32') =>
  normalize(fromCodex(payload, platform), { ts: 1 });
const patch = `*** Begin Patch\n*** Add File: src/${SECRET}.ts\n+${SECRET}\n*** End Patch\n`;

describe('Codex events', () => {
  it('names the shell that really runs', () => {
    const start = tool('PreToolUse', 'Bash', { command: 'npm test' });
    expect(run(start)).toMatchObject({
      kind: 'tool_start',
      tool: 'PowerShell',
      project: 'demo-app',
      signal: { commandClass: 'test' },
    });
    expect(run(start, 'linux')).toMatchObject({ tool: 'Bash' });
  });

  it('claims no result for a finished command, because Codex reports none', () => {
    for (const command of ['npm test', 'npm run build', 'git commit -m x', 'git push']) {
      const event = run(tool('PostToolUse', 'Bash', { command }, 'output\n'))!;
      expect(event).toMatchObject({ kind: 'tool_end', tool: 'PowerShell' });
      expect(event.signal).toBeUndefined();
      expect(readOutcome(event)).toMatchObject({
        test: null,
        build: null,
        error: false,
        commit: false,
        push: false,
      });
    }
  });

  it('still warns about a risky command before it runs', () => {
    const event = run(tool('PreToolUse', 'Bash', { command: 'rm -rf /' }), 'linux')!;
    expect(event.signal?.commandClass).toBe('dangerous');
  });

  it('reads a patch as an edit, with its result', () => {
    const done = (response: string) =>
      run(tool('PostToolUse', 'apply_patch', { command: patch }, response));
    expect(done('Exit code: 0\nOutput:\nSuccess.')).toMatchObject({
      kind: 'tool_end',
      tool: 'Edit',
      signal: { fileExt: '.ts' },
    });
    expect(done('Exit code: 1\nOutput:\nnope')?.signal).toEqual({ fileExt: '.ts', failed: true });
    expect(patchedFile('*** Update File: a b.py\r\n')).toBe('a b.py');
    expect(patchedFile('nothing')).toBeUndefined();
  });

  it('knows a question, a delegation and a plan', () => {
    expect(run(tool('PreToolUse', 'request_user_input', {}))).toMatchObject({
      kind: 'needs_input',
      tool: 'AskUserQuestion',
    });
    expect(run(tool('PreToolUse', 'spawn_agent', {}))?.tool).toBe('Agent');
    const plan = { plan: [{ step: SECRET, status: 'completed' }, { status: 'pending' }] };
    expect(run(tool('PostToolUse', 'update_plan', plan))?.signal).toEqual({
      todo: { done: 1, total: 2 },
    });
  });

  it('follows a whole session', () => {
    const kinds = [
      { hook_event_name: 'SessionStart', source: 'startup' },
      { hook_event_name: 'UserPromptSubmit', prompt: SECRET },
      { hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } },
      { hook_event_name: 'PreCompact', trigger: 'auto' },
      { hook_event_name: 'Stop', last_assistant_message: SECRET },
      { hook_event_name: 'SessionEnd', reason: 'other' },
    ].map((fields) => run({ ...base, ...fields })?.kind);
    expect(kinds).toEqual([
      'session_start',
      'prompt',
      'needs_input',
      'compact',
      'turn_done',
      'session_end',
    ]);
  });

  it('lets nothing private out', () => {
    const payloads = [
      tool('PreToolUse', 'Bash', { command: `echo ${SECRET}` }),
      tool('PostToolUse', 'Bash', { command: `cat ${SECRET}` }, SECRET),
      tool('PostToolUse', 'apply_patch', { command: patch }, `Exit code: 1\n${SECRET}`),
      { ...base, hook_event_name: 'UserPromptSubmit', prompt: SECRET },
      { ...base, hook_event_name: 'Stop', last_assistant_message: SECRET },
    ];
    for (const payload of payloads) {
      const event = petEventSchema.parse(run(payload));
      expect(JSON.stringify(event)).not.toContain(SECRET);
    }
  });

  it('passes odd input through for normalize to reject', () => {
    for (const odd of [null, 'text', [], {}]) expect(run(odd)).toBeNull();
  });
});

describe('the bundled hook, started the way Codex starts it', () => {
  it('translates and delivers', async () => {
    const bundle = help.tempDir('codex-bundle');
    const home = help.tempDir('codex-home');
    const hook = await bundleHook(bundle);
    const daemon = await help.fakeDaemon();
    help.writeDaemon(home, daemon.port);
    const input = JSON.stringify(tool('PreToolUse', 'apply_patch', { command: patch }));
    // A loaded machine can miss the deadline, which loses the event by design: allow retries.
    for (let i = 0; i < 10 && daemon.requests.length === 0; i++) {
      const result = await runHook(hook, home, input, ['codex']);
      expect(result).toMatchObject({ code: 0, stdout: '', stderr: '' });
    }
    await daemon.close();
    expect(daemon.requests[0]?.body).toMatchObject({ kind: 'tool_start', tool: 'Edit' });
    help.removeDir(bundle);
    help.removeDir(home);
  }, 60_000);
});
