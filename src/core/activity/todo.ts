// Todo progress, from TodoWrite counts or one-task-at-a-time updates.
import type { PetEvent } from '../events';
import type { Todo } from '../types';

export type TodoState = Readonly<{
  counts: Todo | null;
  countsTs: number;
  tasks: ReadonlyMap<string, { done: boolean; ts: number }>;
}>;

export function emptyTodo(): TodoState {
  return { counts: null, countsTs: 0, tasks: new Map() };
}

const allDone = (todo: Todo | null): boolean =>
  todo !== null && todo.total > 0 && todo.done >= todo.total;

function nextState(state: TodoState, event: PetEvent): TodoState {
  const { todo, task } = event.signal ?? {};
  if (todo) {
    if (event.ts < state.countsTs) return state;
    return { counts: todo.total > 0 ? todo : null, countsTs: event.ts, tasks: new Map() };
  }
  if (task) {
    const known = state.tasks.get(task.id);
    if (known && event.ts < known.ts) return state;
    const tasks = new Map(state.tasks).set(task.id, { done: task.done, ts: event.ts });
    const done = [...tasks.values()].filter((entry) => entry.done).length;
    const countsTs = Math.max(state.countsTs, event.ts);
    return { counts: { done, total: tasks.size }, countsTs, tasks };
  }
  return state;
}

/** `completed` is set only on the transition into "everything done". */
export function applyTodo(
  state: TodoState,
  event: PetEvent,
): { state: TodoState; completed: Todo | null } {
  const next = nextState(state, event);
  const finished = allDone(next.counts) && !allDone(state.counts);
  return { state: next, completed: finished ? next.counts : null };
}
