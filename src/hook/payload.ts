// Lenient view of a hook's stdin JSON: every field is optional and a wrong type reads as absent.
import * as z from 'zod/mini';

const maybe = <T extends z.ZodMiniType>(schema: T) => z.catch(z.optional(schema), undefined);
const str = () => maybe(z.string());

export const payloadSchema = z.object({
  hook_event_name: str(),
  session_id: str(),
  cwd: str(),
  agent_id: str(),
  agent_type: str(),
  source: str(),
  prompt: str(),
  tool_name: str(),
  tool_input: maybe(z.record(z.string(), z.unknown())),
  tool_response: maybe(z.record(z.string(), z.unknown())),
  error: str(),
  is_interrupt: maybe(z.boolean()),
  notification_type: str(),
  task_id: maybe(z.union([z.string(), z.number()])),
});

export type HookPayload = z.infer<typeof payloadSchema>;
