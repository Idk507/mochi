// The conversation as shown: messages, step cards and the reply being written.
import type { ChatEvent, ChatItem, StepStatus } from '../../core/chat';

const MAX_ITEMS = 200;
/** Streaming text is published at most this often. */
const DRAFT_MS = 80;

type Progress = Exclude<ChatEvent, { type: 'session' } | { type: 'done' }>;
type Message = Exclude<ChatItem, { kind: 'step' }>['kind'];

export function createTranscript(changed: () => void) {
  let items: ChatItem[] = [];
  let draft = '';
  let timer: NodeJS.Timeout | null = null;

  const publish = (): void => {
    if (timer) clearTimeout(timer);
    timer = null;
    changed();
  };
  const push = (item: ChatItem): void => {
    items = [...items, item].slice(-MAX_ITEMS);
    publish();
  };
  const settle = (match: (id: string) => boolean, status: StepStatus): void => {
    items = items.map((item) =>
      item.kind === 'step' && item.status === 'running' && match(item.id)
        ? { ...item, status }
        : item,
    );
  };

  return {
    items: (): ChatItem[] => items,
    draft: (): string => draft,
    add(kind: Message, text: string): void {
      push({ kind, text });
    },
    apply(event: Progress): void {
      if (event.type === 'delta') {
        draft += event.text;
        timer ??= setTimeout(publish, DRAFT_MS);
      } else if (event.type === 'text') {
        // The finished message replaces what was streamed.
        draft = '';
        push({ kind: 'claude', text: event.text });
      } else if (event.type === 'tool') {
        const { id, name, summary } = event;
        push({ kind: 'step', id, name, text: summary, status: 'running' });
      } else {
        settle((id) => id === event.id, event.ok ? 'ok' : 'failed');
        publish();
      }
    },
    /** Ends a turn: keeps any partial reply and closes open steps. */
    finish(ok: boolean): void {
      if (draft.trim()) items = [...items, { kind: 'claude', text: draft }];
      draft = '';
      settle(() => true, ok ? 'ok' : 'failed');
      if (timer) clearTimeout(timer);
      timer = null;
    },
    clear(): void {
      items = [];
      draft = '';
      publish();
    },
  };
}
