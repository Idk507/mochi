// Status chip: activity dot, headline, todo ring and session count.
import type { PetViewState } from '../../core/types';
import { ACTIVITY_LABELS, chipDescription, todoFraction, todoText } from '../logic/format';
import { byId, setText } from './dom';

export function createChip(onOpen: () => void) {
  const root = byId<HTMLButtonElement>('chip');
  const headline = byId('chip-headline');
  const ring = byId('chip-todo');
  const progress = byId<SVGCircleElement>('chip-ring');
  const todoLabel = byId('chip-todo-text');
  const count = byId('chip-count');

  root.addEventListener('click', onOpen);

  return {
    element: root,
    countBadge: count,
    update(view: PetViewState): void {
      const sessions = view.sessions.length;
      const todo = view.todo && view.todo.total > 0 ? view.todo : null;
      root.hidden = !view.headline && !todo && sessions < 2;
      root.dataset['activity'] = view.activity;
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
