import { describe, expect, it } from 'vitest';
import { petEventSchema, type PetEvent } from '../../src/core/events';
import { normalize, projectName } from '../../src/hook/normalize';
import { fixture, fixtureNames } from './helpers';

const TS = 1_700_000_000_000;
const run = (payload: unknown) => normalize(payload, { ts: TS });

type Expected = Pick<PetEvent, 'kind'> & Partial<PetEvent>;

const EXPECTED: Record<string, Expected | null> = {
  '01-session-start': { kind: 'session_start', signal: { source: 'startup' } },
  '02-user-prompt-submit': { kind: 'prompt', signal: { promptLength: 32 } },
  '03-pre-tool-use-read': { kind: 'tool_start', tool: 'Read', signal: { fileExt: '.ts' } },
  '04-task-created': { kind: 'task_update', signal: { task: { id: 'task-001', done: false } } },
  '05-post-tool-use-todo': {
    kind: 'tool_end',
    tool: 'TodoWrite',
    signal: { todo: { done: 1, total: 3 } },
  },
  '06-permission-request': {
    kind: 'needs_input',
    tool: 'Bash',
    signal: { commandClass: 'dangerous' },
  },
  '07-notification-permission': { kind: 'needs_input' },
  '08-notification-idle': null,
  '09-pre-tool-use-ask-user': { kind: 'needs_input', tool: 'AskUserQuestion' },
  '10-post-tool-use-edit': { kind: 'tool_end', tool: 'Edit', signal: { fileExt: '.tsx' } },
  '11-pre-tool-use-bash-test': { kind: 'tool_start', signal: { commandClass: 'test' } },
  '12-post-tool-use-failure-test': {
    kind: 'tool_end',
    signal: { failed: true, commandClass: 'test', exitCode: 1, testResult: 'fail' },
  },
  '13-post-tool-use-failure-interrupt': {
    kind: 'tool_end',
    signal: { failed: true, interrupted: true, commandClass: 'other' },
  },
  '14-pre-tool-use-powershell': {
    kind: 'tool_start',
    tool: 'PowerShell',
    signal: { commandClass: 'dangerous' },
  },
  '15-post-tool-use-powershell-build': {
    kind: 'tool_end',
    signal: { commandClass: 'build', buildResult: 'pass' },
  },
  '16-pre-tool-use-subagent': { kind: 'tool_start', tool: 'Grep', agentId: 'agent-abc123' },
  '17-subagent-stop': { kind: 'subagent_done', agentId: 'agent-abc123' },
  '18-post-tool-use-bash-test': {
    kind: 'tool_end',
    signal: { commandClass: 'test', testResult: 'pass' },
  },
  '19-post-tool-use-bash-commit': { kind: 'tool_end', signal: { commandClass: 'git_commit' } },
  '20-task-completed': { kind: 'task_update', signal: { task: { id: 'task-001', done: true } } },
  '21-pre-compact': { kind: 'compact' },
  '22-stop': { kind: 'turn_done' },
  '23-stop-failure': { kind: 'turn_done', signal: { failed: true } },
  '24-session-end': { kind: 'session_end' },
};

describe('normalize: fixtures', () => {
  it('has an expectation for every fixture', () => {
    expect(fixtureNames().map((name) => name.replace('.json', ''))).toEqual(Object.keys(EXPECTED));
  });

  it.each(Object.entries(EXPECTED))('%s', (name, expected) => {
    const event = run(fixture(`${name}.json`));
    if (expected === null) {
      expect(event).toBeNull();
      return;
    }
    expect(petEventSchema.safeParse(event).success).toBe(true);
    expect(event).toMatchObject({
      v: 1,
      ts: TS,
      project: 'demo-app',
      sessionId: 'sim-4f1c2a9e-0000-4000-8000-000000000001',
      ...expected,
    });
    expect(event?.signal).toEqual(expected.signal);
  });
});

describe('normalize: filtering and robustness', () => {
  const base = { session_id: 's', cwd: '/work/app' };
  const of = (hook_event_name: string, extra: object = {}) =>
    run({ ...base, hook_event_name, ...extra });

  it('drops compaction restarts but keeps other sources', () => {
    expect(of('SessionStart', { source: 'compact' })).toBeNull();
    for (const source of ['resume', 'clear', 'fork']) {
      expect(of('SessionStart', { source })?.signal).toEqual({ source });
    }
    expect(of('SessionStart', { source: 'brand-new' })?.signal).toBeUndefined();
  });

  it('forwards only the listed notification types', () => {
    for (const type of ['elicitation_dialog', 'elicitation_url_dialog', 'agent_needs_input']) {
      expect(of('Notification', { notification_type: type })?.kind).toBe('needs_input');
    }
    for (const type of ['idle_prompt', 'auth_success', 'agent_completed', undefined]) {
      expect(of('Notification', { notification_type: type })).toBeNull();
    }
  });

  it('treats ExitPlanMode as waiting and its completion as a tool end', () => {
    expect(of('PreToolUse', { tool_name: 'ExitPlanMode' })?.kind).toBe('needs_input');
    expect(of('PostToolUse', { tool_name: 'ExitPlanMode' })?.kind).toBe('tool_end');
  });

  it('drops internal subagents, unknown events and unusable input', () => {
    expect(of('SubagentStop', { agent_type: '' })).toBeNull();
    expect(of('SubagentStop')).toBeNull();
    expect(of('PostCompact')).toBeNull();
    expect(of('TaskCreated')).toBeNull();
    expect(run({ hook_event_name: 'Stop' })).toBeNull();
    for (const junk of [null, 1, 'x', [], {}]) expect(run(junk)).toBeNull();
  });

  it('ignores fields of the wrong type instead of failing', () => {
    const event = of('PostToolUse', { tool_name: 'Bash', tool_input: 7, tool_response: 'text' });
    expect(event?.kind).toBe('tool_end');
  });

  it('never reports a pass for background or interrupted commands', () => {
    const post = (tool_input: object, tool_response: object = {}) =>
      of('PostToolUse', { tool_name: 'Bash', tool_input, tool_response })?.signal;
    const command = 'npm test';
    expect(post({ command, run_in_background: true })?.testResult).toBeUndefined();
    expect(post({ command }, { interrupted: true })).toEqual({
      commandClass: 'test',
      interrupted: true,
    });
    expect(post({ command }, { backgroundTaskId: 'b1' })?.testResult).toBeUndefined();
    expect(post({ command })?.testResult).toBe('pass');
  });

  it('prefers CLAUDE_PROJECT_DIR and handles both separators', () => {
    const payload = { ...base, hook_event_name: 'Stop' };
    expect(normalize(payload, { ts: TS, projectDir: 'C:\\a\\My App\\' })?.project).toBe('My App');
    expect(run({ ...payload, cwd: 'C:\\x\\win-app' })?.project).toBe('win-app');
    expect(projectName('/home/me/unix-app///')).toBe('unix-app');
    expect(projectName('')).toBe('unknown');
    expect(projectName(`/${'a'.repeat(500)}`)).toHaveLength(128);
  });

  it('bounds long identifiers so the event stays valid', () => {
    const event = run({ hook_event_name: 'Stop', session_id: 'a'.repeat(500) });
    expect(event?.sessionId).toHaveLength(128);
    expect(of('TaskCompleted', { task_id: 7 })?.signal?.task).toEqual({ id: '7', done: true });
  });
});
