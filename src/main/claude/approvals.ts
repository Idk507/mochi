// Requests waiting for the user's yes or no. No answer means no.
import { toolDetail, type Approval } from '../../core/chat';

export const APPROVAL_TIMEOUT_MS = 110_000;

export function createApprovals(onChange: () => void, timeoutMs = APPROVAL_TIMEOUT_MS) {
  const waiting = new Map<string, { approval: Approval; settle(allow: boolean): void }>();
  let sequence = 0;

  return {
    list: (): Approval[] => [...waiting.values()].map((entry) => entry.approval),
    ask(tool: string, input: unknown): Promise<boolean> {
      const id = `a${(sequence += 1)}`;
      return new Promise((resolve) => {
        const timer = setTimeout(() => settle(false), timeoutMs);
        const settle = (allow: boolean): void => {
          if (!waiting.delete(id)) return;
          clearTimeout(timer);
          resolve(allow);
          onChange();
        };
        waiting.set(id, { approval: { id, tool, detail: toolDetail(input) }, settle });
        onChange();
      });
    },
    decide(id: string, allow: boolean): void {
      waiting.get(id)?.settle(allow);
    },
    denyAll(): void {
      for (const entry of [...waiting.values()]) entry.settle(false);
    },
  };
}
