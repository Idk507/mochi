// Hook stdin JSON -> PetEvent. The output is built from an allow-list and re-validated.
import {
  petEventSchema,
  SESSION_SOURCES,
  type PetEvent,
  type PetEventKind,
  type PetSignal,
} from '../core/events';
import { payloadSchema, type HookPayload } from './payload';
import { toolSignal } from './toolSignal';

export type NormalizeContext = {
  /** ms epoch of the hook process start. */
  ts: number;
  /** CLAUDE_PROJECT_DIR; the payload's cwd is the fallback. */
  projectDir?: string | undefined;
};

type Draft = { kind: PetEventKind; signal?: PetSignal };

const INPUT_TOOLS = new Set(['AskUserQuestion', 'ExitPlanMode']);
const INPUT_NOTIFICATIONS = new Set([
  'permission_prompt',
  'elicitation_dialog',
  'elicitation_url_dialog',
  'agent_needs_input',
]);

/** Opaque identifiers only: anything with spaces or odd characters is left out. */
const identifier = (value: string | undefined, max: number): string | undefined =>
  value && /^[\w.:@-]+$/.test(value) ? value.slice(0, max) : undefined;

export function projectName(directory: string): string {
  const parts = directory.split(/[\\/]+/).filter((part) => part !== '');
  return (parts.pop() ?? 'unknown').slice(0, 128);
}

function task(payload: HookPayload, done: boolean): Draft | null {
  const id = identifier(String(payload.task_id ?? ''), 64);
  return id ? { kind: 'task_update', signal: { task: { id, done } } } : null;
}

function draft(payload: HookPayload): Draft | null {
  switch (payload.hook_event_name) {
    case 'SessionStart': {
      if (payload.source === 'compact') return null;
      const source = SESSION_SOURCES.find((known) => known === payload.source);
      return { kind: 'session_start', ...(source ? { signal: { source } } : {}) };
    }
    case 'SessionEnd':
      return { kind: 'session_end' };
    case 'UserPromptSubmit': {
      const length = payload.prompt?.length;
      return {
        kind: 'prompt',
        ...(length === undefined ? {} : { signal: { promptLength: Math.min(length, 10_000_000) } }),
      };
    }
    case 'PreToolUse':
      return INPUT_TOOLS.has(payload.tool_name ?? '')
        ? { kind: 'needs_input' }
        : { kind: 'tool_start', signal: toolSignal(payload, 'start') };
    case 'PermissionRequest':
      return { kind: 'needs_input', signal: toolSignal(payload, 'start') };
    case 'PostToolUse':
      return { kind: 'tool_end', signal: toolSignal(payload, 'success') };
    case 'PostToolUseFailure':
      return { kind: 'tool_end', signal: toolSignal(payload, 'failure') };
    case 'Notification':
      return INPUT_NOTIFICATIONS.has(payload.notification_type ?? '')
        ? { kind: 'needs_input' }
        : null;
    case 'Stop':
      return { kind: 'turn_done' };
    case 'StopFailure':
      return { kind: 'turn_done', signal: { failed: true } };
    case 'SubagentStop':
      return payload.agent_type ? { kind: 'subagent_done' } : null;
    case 'PreCompact':
      return { kind: 'compact' };
    case 'TaskCreated':
      return task(payload, false);
    case 'TaskCompleted':
      return task(payload, true);
    default:
      return null;
  }
}

export function normalize(input: unknown, context: NormalizeContext): PetEvent | null {
  const parsed = payloadSchema.safeParse(input);
  if (!parsed.success) return null;
  const payload = parsed.data;
  const sessionId = payload.session_id?.slice(0, 128);
  const result = sessionId ? draft(payload) : null;
  if (!result) return null;
  const tool = identifier(payload.tool_name, 128);
  const agentId = identifier(payload.agent_id, 128);
  const event = petEventSchema.safeParse({
    v: 1,
    ts: context.ts,
    sessionId,
    project: projectName(context.projectDir || payload.cwd || ''),
    kind: result.kind,
    ...(tool ? { tool } : {}),
    ...(agentId ? { agentId } : {}),
    ...(result.signal && Object.keys(result.signal).length > 0 ? { signal: result.signal } : {}),
  });
  return event.success ? event.data : null;
}
