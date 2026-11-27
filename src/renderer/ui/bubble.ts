// Speech bubble: typewriter text, hides itself at `expiresAt`, click to dismiss.
import type { Bubble, PetViewState } from '../../core/types';
import { BUBBLE_ICONS, BUBBLE_LABELS, typed, visibleBubble } from '../logic/bubbleRules';
import { RENDER } from '../logic/timings';
import { byId } from './dom';

export function createBubble(onDismiss: (id: string) => void, onChange: () => void) {
  const root = byId<HTMLButtonElement>('bubble');
  const icon = byId('bubble-icon');
  const ghost = byId('bubble-ghost');
  const text = byId('bubble-text');
  const announcer = byId('announcer');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dismissed = new Set<string>();
  let shown: Bubble | null = null;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  let typing: ReturnType<typeof setInterval> | undefined;

  function hide(): void {
    clearTimeout(expiry);
    clearInterval(typing);
    if (!shown) return;
    shown = null;
    root.hidden = true;
    announcer.textContent = '';
    onChange();
  }

  function type(full: string): void {
    clearInterval(typing);
    if (motion.matches) {
      text.textContent = full;
      return;
    }
    const startedAt = Date.now();
    text.textContent = '';
    typing = setInterval(() => {
      const part = typed(full, Date.now() - startedAt, RENDER.typeMsPerChar);
      text.textContent = part;
      if (part === full) clearInterval(typing);
    }, RENDER.typeMsPerChar);
  }

  function show(bubble: Bubble): void {
    const isNew = shown?.id !== bubble.id || shown.text !== bubble.text;
    shown = bubble;
    clearTimeout(expiry);
    expiry = setTimeout(hide, Math.max(0, bubble.expiresAt - Date.now()));
    if (!isNew) return;
    root.hidden = false;
    root.dataset['kind'] = bubble.kind;
    root.setAttribute('aria-label', `${BUBBLE_LABELS[bubble.kind]}: ${bubble.text}. Dismiss`);
    icon.textContent = BUBBLE_ICONS[bubble.kind];
    icon.hidden = !BUBBLE_ICONS[bubble.kind];
    // The invisible copy holds the final size, so the bubble does not grow while typing.
    ghost.textContent = bubble.text;
    announcer.textContent = `${BUBBLE_LABELS[bubble.kind]}: ${bubble.text}`;
    type(bubble.text);
    onChange();
  }

  root.addEventListener('click', () => {
    if (!shown) return;
    const { id } = shown;
    dismissed.add(id);
    hide();
    onDismiss(id);
  });

  return {
    element: root,
    update(view: PetViewState): void {
      const next = visibleBubble(view, dismissed, Date.now());
      if (next) show(next);
      else hide();
    },
  };
}
