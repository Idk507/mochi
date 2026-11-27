// Panel: session list, bond bar, streak and stats.
import { BOND } from '../../core/config';
import type { PetViewState, SessionView } from '../../core/types';
import { percent, stateLine, streakText, timeSince, todoText } from '../logic/format';
import { byId, el, setText } from './dom';

function sessionRow(session: SessionView, now: number): HTMLLIElement {
  const row = el('li', 'session');
  row.dataset['activity'] = session.activity;
  const project = el('strong', 'session-project', session.project);
  project.title = session.project;
  const detail = el('span', 'session-state', stateLine(session));
  if (session.todo && session.todo.total > 0) {
    detail.append(el('span', 'session-todo', `${todoText(session.todo)} tasks`));
  }
  row.append(
    el('span', 'dot'),
    project,
    el('span', 'session-time', timeSince(session.since, now)),
    detail,
  );
  return row;
}

export function createPanelStatus() {
  const list = byId<HTMLUListElement>('sessions');
  const empty = byId('sessions-empty');
  const level = byId('bond-level');
  const bar = byId('bond-bar');
  const fill = byId('bond-fill');
  const streak = byId('streak');
  const stats = {
    testsPassed: byId('stat-passed'),
    testsFailed: byId('stat-failed'),
    commits: byId('stat-commits'),
    sessions: byId('stat-sessions'),
  };

  function sessions(view: PetViewState): void {
    const now = Date.now();
    list.replaceChildren(...view.sessions.map((session) => sessionRow(session, now)));
    empty.hidden = view.sessions.length > 0;
  }

  return {
    /** Refreshes only the "time since" labels. */
    tick: sessions,
    update(view: PetViewState): void {
      sessions(view);
      const bond = percent(view.bond.value, BOND.max);
      setText(level, `${view.bond.levelName} · ${Math.floor(view.bond.value)}/${BOND.max}`);
      fill.style.width = `${bond}%`;
      bar.setAttribute('aria-valuenow', String(bond));
      bar.setAttribute('aria-valuetext', `${view.bond.levelName}, ${bond} percent`);
      setText(streak, streakText(view.streakDays));
      for (const key of Object.keys(stats) as (keyof typeof stats)[]) {
        setText(stats[key], String(view.stats[key]));
      }
    },
  };
}
