// The conversation: greeting, messages, step cards, the live reply and approval cards.
import { briefing, greeting } from '../../core/assistant';
import type { Approval, ChatApi, ChatItem, ChatState } from '../../core/chat';
import type { PetViewState } from '../../core/types';
import { workingLabel } from '../logic/chatView';
import { byId, setText } from '../ui/dom';
import { renderMarkdown } from './markdownDom';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), { className, textContent: text });
}

function bubble(item: ChatItem): HTMLElement {
  if (item.kind === 'step') {
    const card = element('div', `step ${item.status}`);
    card.append(
      element('i', 'state'),
      element('strong', '', item.name),
      element('span', '', item.text),
    );
    card.title = item.text;
    return card;
  }
  if (item.kind !== 'claude') return element('div', `item ${item.kind}`, item.text);
  const reply = element('div', 'item claude');
  reply.append(...renderMarkdown(item.text));
  return reply;
}

export function createMessages(api: ChatApi) {
  const log = byId('log');
  const items = byId('items');
  const draft = byId('draft');
  const approvals = byId('approvals');
  let shown = '';
  let asked = '';

  const approvalCard = ({ id, tool, detail }: Approval): HTMLElement => {
    const card = element('div', 'approval');
    const allow = element('button', 'chip primary', 'Allow once');
    const deny = element('button', 'chip', 'Deny');
    allow.addEventListener('click', () => api.decide(id, true));
    deny.addEventListener('click', () => api.decide(id, false));
    const buttons = element('div', 'row end');
    buttons.append(deny, allow);
    const title = element('strong', '', `May I let Claude use ${tool}?`);
    card.append(title, element('pre', '', detail), buttons);
    return card;
  };

  /** Follows new text unless the user has scrolled up to read. */
  const atEnd = (): boolean => log.scrollHeight - log.scrollTop - log.clientHeight < 80;

  return {
    view(view: PetViewState): void {
      setText(byId('hello'), greeting(new Date().getHours()));
      setText(byId('brief'), briefing(view));
    },
    update(state: ChatState): void {
      const follow = atEnd();
      const next = JSON.stringify(state.items);
      if (next !== shown) {
        shown = next;
        items.replaceChildren(...state.items.map(bubble));
      }
      byId('hero').hidden = state.items.length > 0;
      draft.hidden = !state.draft;
      draft.replaceChildren(...renderMarkdown(state.draft));
      byId('typing').hidden = !state.busy || state.draft !== '' || state.approvals.length > 0;
      setText(byId('doing'), workingLabel(state));
      const waiting = state.approvals.map((a) => a.id).join();
      if (waiting !== asked) {
        asked = waiting;
        approvals.replaceChildren(...state.approvals.map(approvalCard));
      }
      if (follow) log.scrollTop = log.scrollHeight;
    },
  };
}
