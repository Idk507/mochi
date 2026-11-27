// Text for the chip and the panel.
import type { ActivityState, SessionView, Todo } from '../../core/types';

export const ACTIVITY_LABELS: Record<ActivityState, string> = {
  waiting: 'Needs you',
  error: 'Hit an error',
  working: 'Working',
  thinking: 'Thinking',
  done: 'Done',
  idle: 'Idle',
};

export function timeSince(since: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - since) / 1000));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${String(minutes % 60).padStart(2, '0')}m`;
  return `${Math.floor(hours / 24)}d`;
}

export function stateLine(session: SessionView): string {
  const label = ACTIVITY_LABELS[session.activity];
  return session.activity === 'working' && session.tool ? `${label} · ${session.tool}` : label;
}

export function todoText(todo: Todo): string {
  return `${todo.done}/${todo.total}`;
}

/** Share of the todo list that is done, from 0 to 1. */
export function todoFraction(todo: Todo): number {
  if (todo.total <= 0) return 0;
  return Math.min(1, Math.max(0, todo.done / todo.total));
}

export function streakText(days: number): string {
  if (days <= 0) return 'A streak starts with your next session';
  return days === 1 ? 'Day 1 of a new streak' : `${days}-day streak`;
}

export function percent(value: number, max: number): number {
  return max <= 0 ? 0 : Math.round(Math.min(1, Math.max(0, value / max)) * 100);
}

export function chipDescription(
  headline: string | null,
  todo: Todo | null,
  sessions: number,
): string {
  const parts = [headline ?? 'No active work'];
  if (todo && todo.total > 0) parts.push(`${todo.done} of ${todo.total} tasks done`);
  if (sessions > 1) parts.push(`${sessions} sessions`);
  return `${parts.join('. ')}. Open the panel`;
}

/** "24:59" until the focus timer ends; never negative. */
export function countdownText(endsAt: number, now: number): string {
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}
