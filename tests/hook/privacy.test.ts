// Golden rule 2: nothing typed, read or printed in a session may leave the hook.
import { describe, expect, it } from 'vitest';
import { normalize } from '../../src/hook/normalize';
import { fixture, fixtureNames } from './helpers';

const SECRET = 'zzSECRETzz';
const KEPT = new Set(['hook_event_name', 'session_id', 'tool_name', 'agent_id', 'task_id']);
const ENUMS = new Set(['source', 'notification_type', 'status']);

/** Replaces every string that is not an identifier or a routing value with a marked secret. */
function poison(value: unknown, key = ''): unknown {
  if (KEPT.has(key) || ENUMS.has(key)) return value;
  if (key === 'cwd') return `C:\\Users\\${SECRET}\\${SECRET}\\demo-app`;
  if (key === 'file_path') return `/home/${SECRET}/${SECRET}.ts`;
  if (key === 'command') return `${String(value)} --token=${SECRET} "${SECRET}" ./${SECRET}`;
  if (typeof value === 'string') return `${value} ${SECRET}`;
  if (Array.isArray(value)) return value.map((item) => poison(item));
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, poison(v, k)]));
}

const EVERY_PRIVATE_FIELD = {
  prompt: SECRET,
  tool_input: {
    command: SECRET,
    file_path: `${SECRET}.${SECRET}${SECRET}`,
    content: SECRET,
    [SECRET]: SECRET,
  },
  tool_response: { stdout: SECRET, stderr: SECRET },
  error: `Exit code 1\n${SECRET}`,
  error_details: SECRET,
  message: SECRET,
  title: SECRET,
  session_title: SECRET,
  last_assistant_message: SECRET,
  custom_instructions: SECRET,
  transcript_path: SECRET,
  agent_transcript_path: SECRET,
  scratchpad_dir: SECRET,
  task_subject: SECRET,
  task_description: SECRET,
  teammate_name: SECRET,
  team_name: SECRET,
  reason: SECRET,
  agent_type: SECRET,
  background_tasks: [{ command: SECRET }],
  session_crons: [{ prompt: SECRET }],
  permission_suggestions: [{ rules: [SECRET] }],
};

const EVENTS = [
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

const send = (payload: unknown) => JSON.stringify(normalize(payload, { ts: 1 }));

describe('privacy', () => {
  it.each(fixtureNames())('%s leaks nothing', (name) => {
    expect(send(poison(fixture(name)))).not.toContain(SECRET);
  });

  it.each(EVENTS)('%s ignores every private field', (event) => {
    for (const tool_name of ['Bash', 'PowerShell', 'Edit', 'TodoWrite']) {
      const output = send({
        ...EVERY_PRIVATE_FIELD,
        hook_event_name: event,
        session_id: 'session-1',
        cwd: `/home/${SECRET}/demo-app`,
        tool_name,
        task_id: 't1',
        notification_type: 'permission_prompt',
        source: SECRET,
      });
      expect(output).not.toContain(SECRET);
      expect(output.toLowerCase()).not.toContain(SECRET.toLowerCase());
    }
  });

  it('drops identifiers that contain free text', () => {
    const output = send({
      hook_event_name: 'PreToolUse',
      session_id: 'session-1',
      tool_name: `Bash ${SECRET}`,
      agent_id: `my ${SECRET}`,
    });
    expect(output).not.toContain(SECRET);
    const task = { hook_event_name: 'TaskCreated', session_id: 's', task_id: `fix ${SECRET}` };
    expect(send(task)).toBe('null');
  });
});
