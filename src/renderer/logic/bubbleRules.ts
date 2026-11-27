// When a bubble may be shown, and how much of it the typewriter has revealed.
import type { Bubble, BubbleKind, PetViewState } from '../../core/types';

export const BUBBLE_LABELS: Record<BubbleKind, string> = {
  speech: 'Pet says',
  alert: 'Needs you',
  done: 'Finished',
  milestone: 'Milestone',
  recap: 'Today',
};

export const BUBBLE_ICONS: Record<BubbleKind, string> = {
  speech: '',
  alert: '!',
  done: '✓',
  milestone: '★',
  recap: '≡',
};

/** Quiet and focus modes are honoured here as well as in the brain. */
export function visibleBubble(
  view: PetViewState,
  dismissed: ReadonlySet<string>,
  now: number,
): Bubble | null {
  const { bubble, quiet, focus } = view;
  if (!bubble || quiet || dismissed.has(bubble.id) || bubble.expiresAt <= now) return null;
  if (focus && bubble.kind !== 'alert' && bubble.kind !== 'done') return null;
  return bubble;
}

const segmenter = new Intl.Segmenter();

/** The first characters of `text` after `elapsedMs`, never splitting an emoji. */
export function typed(text: string, elapsedMs: number, msPerChar: number): string {
  const characters = Array.from(segmenter.segment(text), (part) => part.segment);
  const count = Math.max(0, Math.floor(elapsedMs / msPerChar));
  return characters.slice(0, count).join('');
}
