// The living header: the pet itself, its mood in words, and its colours.
import type { ChatState } from '../../core/chat';
import type { PetAssets } from '../../core/ipc';
import { animationForEmotion, resolveAnimation, type PetManifest } from '../../core/petpack';
import type { PetViewState } from '../../core/types';
import { createAnimator } from '../animator';
import { accentFor, moodLine, poseFor } from '../logic/chatView';
import { byId, setText } from '../ui/dom';
import { loadSheet } from '../ui/sheet';

export function createHeader() {
  const canvas = byId<HTMLCanvasElement>('avatar');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pack: PetManifest | null = null;
  let view: PetViewState | null = null;
  let chat: ChatState | null = null;
  let playing = '';

  const animator = createAnimator(canvas, {
    // One-off reactions replay for as long as the mood lasts.
    finished: (name) => animator.play(name),
    stepped: () => {},
  });

  function show(): void {
    setText(byId('mood'), moodLine(view, chat));
    if (!pack) return;
    const pose = chat ? poseFor(chat) : null;
    const wanted = pose
      ? resolveAnimation(pack, pose)
      : view
        ? animationForEmotion(pack, view.emotion)
        : 'idle';
    if (wanted === playing) return;
    playing = wanted;
    animator.play(wanted);
  }

  animator.setStill(calm.matches);
  calm.addEventListener('change', () => animator.setStill(calm.matches));
  document.addEventListener('visibilitychange', () => animator.setPaused(document.hidden));

  return {
    setPet(assets: PetAssets): void {
      loadSheet(assets)
        .then((sheet) => {
          pack = assets.manifest;
          playing = '';
          animator.setPet(pack, sheet.image);
          setText(byId('pet-name'), pack.name);
          const { accent, soft } = accentFor(pack.id);
          document.documentElement.style.setProperty('--accent', accent);
          document.documentElement.style.setProperty('--accent-soft', soft);
          show();
        })
        .catch((error: unknown) => console.error('Mochi could not load the pet', error));
    },
    view(next: PetViewState): void {
      view = next;
      show();
    },
    update(next: ChatState): void {
      chat = next;
      show();
    },
  };
}
