// Chat with the user's own Claude Code: stream parsing, approvals and shared shapes. Pure.
// Chat text lives only in memory: it is never logged or written to disk (D13).
import * as z from 'zod/mini';

export const CHAT_MODELS = ['', 'haiku', 'sonnet', 'opus'] as const;
export type ChatModel = (typeof CHAT_MODELS)[number];

/** `manual` asks before acting; `plan` lets Claude look and propose, changing nothing. */
export const CHAT_MODES = ['manual', 'plan'] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

export type ChatEvent =
  | { type: 'session'; sessionId: string }
  | { type: 'delta'; text: string }
  | { type: 'text'; text: string }
  | { type: 'tool'; id: string; name: string; summary: string }
  | { type: 'toolDone'; id: string; ok: boolean }
  | { type: 'done'; ok: boolean; costUsd: number | null; error: string | null };

export type StepStatus = 'running' | 'ok' | 'failed';

export type ChatItem =
  | { kind: 'you' | 'claude' | 'mochi' | 'note' | 'error'; text: string }
  | { kind: 'step'; id: string; name: string; text: string; status: StepStatus };

/** Something Claude wants to do, shown in full before the user decides. */
export type Approval = { id: string; tool: string; detail: string };

export type ClaudeStatus = {
  /** False until the first check has finished. */
  checked: boolean;
  found: boolean;
  path: string | null;
  version: string | null;
  /** Null while unknown. Only the yes/no is kept, never account details. */
  signedIn: boolean | null;
  pluginInstalled: boolean | null;
};

export type ChatState = {
  claude: ClaudeStatus;
  folder: string;
  model: ChatModel;
  mode: ChatMode;
  voice: boolean;
  busy: boolean;
  items: ChatItem[];
  /** The reply as it is being written. */
  draft: string;
  approvals: Approval[];
  startAtLogin: boolean;
  /** The command that signs in, for the user to run themselves. */
  signInCommand: string | null;
  /** Whether this conversation can be continued in a terminal. */
  canContinue: boolean;
};

/** How the chat window sits: attached to the pet, or free. */
export type ChatDock = { docked: boolean; side: 'left' | 'right' };

export const CHAT_IPC = {
  update: 'chat:update',
  dock: 'chat:dock',
  view: 'chat:view',
  pet: 'chat:pet',
  state: 'chat:state',
  ready: 'chat:ready',
  send: 'chat:send',
  stop: 'chat:stop',
  reset: 'chat:reset',
  decide: 'chat:decide',
  pickFolder: 'chat:pick-folder',
  setModel: 'chat:set-model',
  setMode: 'chat:set-mode',
  setVoice: 'chat:set-voice',
  recheck: 'chat:recheck',
  installPlugin: 'chat:install-plugin',
  startAtLogin: 'chat:start-at-login',
  copySignIn: 'chat:copy-sign-in',
  copyResume: 'chat:copy-resume',
  openGuide: 'chat:open-guide',
  openSession: 'chat:open-session',
  minimize: 'chat:minimize',
  toggleDock: 'chat:toggle-dock',
} as const;

/** The only web page the chat can open: Anthropic's install guide. */
export const INSTALL_GUIDE = 'https://code.claude.com/docs/en/setup';

/** Exposed to the chat window as `window.mochiChat`. */
export type ChatApi = {
  state(): Promise<ChatState>;
  /** Call once listeners are attached; main replies with the pet and its view. */
  ready(): void;
  onUpdate(listener: (state: ChatState) => void): void;
  onDock(listener: (dock: ChatDock) => void): void;
  onView(listener: (view: import('./types').PetViewState) => void): void;
  onPet(listener: (pet: import('./ipc').PetAssets) => void): void;
  send(text: string): void;
  stop(): void;
  reset(): void;
  decide(id: string, allow: boolean): void;
  pickFolder(): void;
  setModel(model: ChatModel): void;
  setMode(mode: ChatMode): void;
  setVoice(enabled: boolean): void;
  recheck(): void;
  installPlugin(): void;
  setStartAtLogin(enabled: boolean): void;
  copySignIn(): void;
  copyResume(): void;
  openGuide(): void;
  /** `chat` (this conversation), `folder`, or the id of a session the pet is following. */
  openSession(target: string): void;
  minimize(): void;
  toggleDock(): void;
};

/** Body of `POST /approval`, sent by the approval hook of a chat session. */
export const approvalRequestSchema = z.strictObject({
  sessionId: z.string().check(z.minLength(1), z.maxLength(128)),
  tool: z.string().check(z.minLength(1), z.maxLength(200)),
  input: z.unknown(),
});
export type ApprovalRequest = z.infer<typeof approvalRequestSchema>;

/** What a PermissionRequest hook prints to answer Claude Code. */
export function decisionOutput(allow: boolean): string {
  return JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PermissionRequest',
      decision: allow
        ? { behavior: 'allow' }
        : { behavior: 'deny', message: 'The user did not allow this in Mochi.' },
    },
  });
}

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const string = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Everything the user needs to see before allowing a tool. Never shortened. */
export function toolDetail(input: unknown): string {
  const fields = Object.entries(record(input));
  if (fields.length === 0) return JSON.stringify(input ?? null);
  return fields
    .map(([key, value]) => {
      const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
      return text.includes('\n') ? `${key}:\n${text}` : `${key}: ${text}`;
    })
    .join('\n');
}

/** A short line for a step card, such as the command or file. */
export function toolSummary(name: string, input: unknown): string {
  const fields = record(input);
  const main = ['command', 'file_path', 'pattern', 'query', 'url', 'description']
    .map((key) => string(fields[key]))
    .find(Boolean);
  const line = main ? main.replace(/\s+/g, ' ') : name;
  return line.length > 160 ? `${line.slice(0, 157)}...` : line;
}

const blocks = (message: unknown): Record<string, unknown>[] => {
  const content = record(message)['content'];
  return Array.isArray(content) ? content.map(record) : [];
};

function assistantEvents(message: unknown): ChatEvent[] {
  return blocks(message).flatMap((part): ChatEvent[] => {
    if (part['type'] === 'text' && string(part['text']).trim()) {
      return [{ type: 'text', text: string(part['text']) }];
    }
    if (part['type'] !== 'tool_use') return [];
    const name = string(part['name']);
    const summary = toolSummary(name, part['input']);
    return [{ type: 'tool', id: string(part['id']), name, summary }];
  });
}

function toolResults(message: unknown): ChatEvent[] {
  return blocks(message).flatMap((part): ChatEvent[] =>
    part['type'] === 'tool_result'
      ? [{ type: 'toolDone', id: string(part['tool_use_id']), ok: part['is_error'] !== true }]
      : [],
  );
}

/** One line of `--output-format stream-json`. Anything unfamiliar is ignored. */
export function parseStreamLine(line: string): ChatEvent[] {
  let data: Record<string, unknown>;
  try {
    data = record(JSON.parse(line));
  } catch {
    return [];
  }
  if (data['type'] === 'system' && data['subtype'] === 'init') {
    const sessionId = string(data['session_id']);
    return sessionId ? [{ type: 'session', sessionId }] : [];
  }
  // Subagents' own messages stay out of the conversation.
  if (data['parent_tool_use_id']) return [];
  if (data['type'] === 'assistant') return assistantEvents(data['message']);
  if (data['type'] === 'user') return toolResults(data['message']);
  if (data['type'] === 'stream_event') {
    const delta = record(record(data['event'])['delta']);
    const text = delta['type'] === 'text_delta' ? string(delta['text']) : '';
    return text ? [{ type: 'delta', text }] : [];
  }
  if (data['type'] !== 'result') return [];
  const ok = data['is_error'] !== true;
  const cost = data['total_cost_usd'];
  return [
    {
      type: 'done',
      ok,
      costUsd: typeof cost === 'number' ? cost : null,
      error: ok ? null : string(data['result']) || string(data['subtype']) || 'Claude stopped.',
    },
  ];
}
