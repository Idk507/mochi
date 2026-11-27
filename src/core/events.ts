// The privacy boundary: the only data that ever leaves the hook. Strict objects reject extras.
import * as z from 'zod/mini';

export const PET_EVENT_KINDS = [
  'session_start',
  'session_end',
  'prompt',
  'tool_start',
  'tool_end',
  'needs_input',
  'turn_done',
  'subagent_done',
  'compact',
  'task_update',
] as const;

export const COMMAND_CLASSES = [
  'test',
  'build',
  'install',
  'git_commit',
  'git_push',
  'lint',
  'dangerous',
  'other',
] as const;

export const SESSION_SOURCES = ['startup', 'resume', 'clear', 'fork'] as const;

const text = (max: number) => z.string().check(z.minLength(1), z.maxLength(max));
const count = () => z.int().check(z.minimum(0), z.maximum(10_000_000));
const result = () => z.enum(['pass', 'fail']);

export const signalSchema = z.strictObject({
  fileExt: z.optional(text(16)),
  exitCode: z.optional(z.int()),
  commandClass: z.optional(z.enum(COMMAND_CLASSES)),
  testResult: z.optional(result()),
  buildResult: z.optional(result()),
  /** Whole-list counts (TodoWrite). */
  todo: z.optional(z.strictObject({ done: count(), total: count() })),
  /** One task changing (Task tools). `id` is an opaque identifier, never the title. */
  task: z.optional(z.strictObject({ id: text(64), done: z.boolean() })),
  promptLength: z.optional(count()),
  failed: z.optional(z.boolean()),
  interrupted: z.optional(z.boolean()),
  /** Only on session_start. */
  source: z.optional(z.enum(SESSION_SOURCES)),
});

export const petEventSchema = z.strictObject({
  v: z.literal(1),
  /** ms epoch of the hook process start. */
  ts: z.int().check(z.minimum(0)),
  sessionId: text(128),
  /** Basename of the project folder only. */
  project: text(128),
  kind: z.enum(PET_EVENT_KINDS),
  tool: z.optional(text(128)),
  /** Present when the event comes from a subagent. */
  agentId: z.optional(text(128)),
  signal: z.optional(signalSchema),
});

export type PetEventKind = (typeof PET_EVENT_KINDS)[number];
export type CommandClass = (typeof COMMAND_CLASSES)[number];
export type PetSignal = z.infer<typeof signalSchema>;
export type PetEvent = z.infer<typeof petEventSchema>;
