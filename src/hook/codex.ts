// Translates a Codex hook payload into the shape `normalize` reads (D15). Verified against
// Codex 0.171 on Windows; see ARCHITECTURE.md §4. Nothing here leaves the hook.

type Fields = Record<string, unknown>;

const isRecord = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Codex tool names that mean the same as a tool Mochi already knows. */
const SAME_AS: Record<string, string> = {
  apply_patch: 'Edit',
  request_user_input: 'AskUserQuestion',
  spawn_agent: 'Agent',
  update_plan: 'TodoWrite',
};

/** The first file a patch touches. Only its extension is ever sent on. */
export function patchedFile(patch: string): string | undefined {
  return /^\*\*\* (?:Add|Update|Delete) File: (.+?)[ \t\r]*$/m.exec(patch)?.[1];
}

/** `apply_patch` starts its output with an exit status. Shell commands report none. */
function patchFailed(response: unknown): boolean {
  const match = typeof response === 'string' ? /^Exit code: (\d+)/.exec(response) : null;
  return match !== null && match[1] !== '0';
}

function toolInput(tool: string, input: Fields, finished: boolean, shell: string): Fields {
  if (tool === 'apply_patch') {
    const command = input['command'];
    const file = typeof command === 'string' ? patchedFile(command) : undefined;
    return file ? { file_path: file } : {};
  }
  if (tool === 'update_plan') return { todos: input['plan'] };
  // Codex does not say how a command ended. Without the command, a finished one counts as
  // neither a pass nor a fail, and a failed commit is never celebrated.
  if (shell && finished) return {};
  return input;
}

export function fromCodex(input: unknown, platform: NodeJS.Platform): unknown {
  if (!isRecord(input)) return input;
  const tool = input['tool_name'];
  if (typeof tool !== 'string') return input;
  const event = input['hook_event_name'];
  const finished = event === 'PostToolUse';
  // Codex calls its shell `Bash` everywhere; on Windows it runs PowerShell.
  const shell = tool === 'Bash' ? (platform === 'win32' ? 'PowerShell' : 'Bash') : '';
  const given = input['tool_input'];
  const failed = finished && tool === 'apply_patch' && patchFailed(input['tool_response']);
  return {
    ...input,
    hook_event_name: failed ? 'PostToolUseFailure' : event,
    tool_name: shell || (Object.hasOwn(SAME_AS, tool) ? SAME_AS[tool] : tool),
    tool_input: isRecord(given) ? toolInput(tool, given, finished, shell) : undefined,
    tool_response: undefined,
  };
}
