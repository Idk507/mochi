// Status chip: activity dot, headline, todo ring and session count.
import type { PetViewState } from '../../core/types';
import {
  ACTIVITY_LABELS,
  chipDescription,
  countdownText,
  todoFraction,
  todoText,
} from '../logic/format';
import { byId, setText } from './dom';

export function createChip(onOpen: () => void) {
  const root = byId<HTMLButtonElement>('chip');
  const headline = byId('chip-headline');
  const ring = byId('chip-todo');
  const progress = byId<SVGCircleElement>('chip-ring');
  const todoLabel = byId('chip-todo-text');
  const count = byId('chip-count');
  const timer = byId('chip-timer');
  let clock: ReturnType<typeof setInterval> | undefined;
  let endsAt = 0;
  const showTime = () => setText(timer, `Focus ${countdownText(endsAt, Date.now())}`);

  root.addEventListener('click', onOpen);

  return {
    element: root,
    countBadge: count,
    update(view: PetViewState): void {
      const sessions = view.sessions.length;
      const todo = view.todo && view.todo.total > 0 ? view.todo : null;
      root.hidden = !view.headline && !todo && !view.timer && sessions < 2;
      timer.hidden = !view.timer;
      clearInterval(clock);
      if (view.timer) {
        endsAt = view.timer.endsAt;
        showTime();
        clock = setInterval(showTime, 1000);
      }
      root.dataset['activity'] = view.activity;
      // With only a timer running, the countdown is the whole message.
      headline.hidden = !view.headline && view.timer !== null;
      setText(headline, view.headline ?? ACTIVITY_LABELS[view.activity]);
      headline.title = headline.textContent ?? '';
      ring.hidden = !todo;
      if (todo) {
        // The circle has pathLength=100, so the dash is a percentage.
        progress.setAttribute('stroke-dasharray', `${todoFraction(todo) * 100} 100`);
        setText(todoLabel, todoText(todo));
      }
      count.hidden = sessions < 2;
      setText(count, String(sessions));
      root.setAttribute('aria-label', chipDescription(view.headline, todo, sessions));
    },
  };
}
