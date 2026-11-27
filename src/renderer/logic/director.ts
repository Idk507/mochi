// Decides which animation to start: emotion, drag, blinks, encores and the odd dance.
import { UI } from '../../core/config';
import { animationForEmotion, resolveAnimation, type PetManifest } from '../../core/petpack';
import type { PetViewState } from '../../core/types';
import { RENDER } from './timings';

export type Scene = {
  pack: PetManifest;
  view: PetViewState | null;
  dragging: boolean;
  reducedMotion: boolean;
};

export function isCalmWait(view: PetViewState): boolean {
  return view.waitingCalm && view.activity === 'waiting' && view.emotion === 'alert';
}

/** The animation that expresses the current state, before any flourishes. */
export function baseAnimation({ pack, view, dragging }: Scene): string {
  if (dragging) return resolveAnimation(pack, 'dragged');
  if (!view || isCalmWait(view)) return resolveAnimation(pack, 'idle');
  return animationForEmotion(pack, view.emotion);
}

const canDance = ({ pack, view, dragging, reducedMotion }: Scene): boolean =>
  !dragging &&
  !reducedMotion &&
  view !== null &&
  view.danceUnlocked &&
  (view.emotion === 'happy' || view.emotion === 'proud') &&
  pack.animations['dance'] !== undefined;

const sceneKey = ({ pack, view, dragging }: Scene): string => {
  if (dragging) return `${pack.id}:drag`;
  return view ? `${pack.id}:${view.emotion}:${isCalmWait(view)}` : `${pack.id}:none`;
};

export function createDirector(rng: () => number) {
  let key = '';
  let chosen = 'idle';
  let encores = 0;
  let encoreAt: number | null = null;
  let blinkAt: number | null = null;

  const nextBlink = (now: number) => now + UI.blinkMinMs + rng() * (UI.blinkMaxMs - UI.blinkMinMs);

  return {
    /** Forget the scene, for a pet whose sheet was just (re)loaded. */
    reset(): void {
      key = '';
    },
    /** Returns an animation to start when the scene changed, otherwise null. */
    update(scene: Scene, now: number): string | null {
      const next = sceneKey(scene);
      if (next === key) return null;
      key = next;
      encores = 0;
      encoreAt = null;
      blinkAt = nextBlink(now);
      chosen = canDance(scene) && rng() < RENDER.danceChance ? 'dance' : baseAnimation(scene);
      return chosen;
    },
    /** Call when a one-shot animation has ended. */
    finished(name: string, now: number): void {
      if (name === chosen && encores < RENDER.maxEncores) encoreAt = now + RENDER.encoreDelayMs;
    },
    /** Call on every animation step. */
    tick(scene: Scene, playing: string, now: number): string | null {
      if (scene.reducedMotion) return null;
      if (playing !== 'idle') {
        blinkAt = nextBlink(now);
        return null;
      }
      if (encoreAt !== null && now >= encoreAt) {
        encoreAt = null;
        encores += 1;
        return chosen;
      }
      if (blinkAt !== null && now >= blinkAt) {
        blinkAt = nextBlink(now);
        return scene.pack.animations['blink'] ? 'blink' : null;
      }
      return null;
    },
  };
}
