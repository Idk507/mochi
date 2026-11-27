// Sprite frame stepping: loops, or plays once and moves on to `next`.
import { resolveAnimation, type Animation, type PetManifest } from '../../core/petpack';

export type Playback = { name: string; frame: number };

export type Step = {
  playback: Playback;
  /** Name of a one-shot animation that has just ended. */
  finished: string | null;
};

export type FrameRect = { x: number; y: number; width: number; height: number };

const STILL: Animation = { row: 0, frames: 1, fps: 1, loop: true };

export function animationOf(pack: PetManifest, name: string): Animation {
  return pack.animations[resolveAnimation(pack, name)] ?? STILL;
}

export function startAnimation(pack: PetManifest, name: string): Playback {
  return { name: resolveAnimation(pack, name), frame: 0 };
}

export function stepAnimation(pack: PetManifest, current: Playback): Step {
  const animation = animationOf(pack, current.name);
  const frame = current.frame + 1;
  if (frame < animation.frames) {
    return { playback: { name: current.name, frame }, finished: null };
  }
  if (animation.loop) return { playback: { name: current.name, frame: 0 }, finished: null };
  return {
    playback: startAnimation(pack, animation.next ?? 'idle'),
    finished: current.name,
  };
}

export function frameDelayMs(pack: PetManifest, name: string): number {
  return Math.round(1000 / animationOf(pack, name).fps);
}

/** Where a frame sits on the sprite sheet. */
export function frameRect(pack: PetManifest, playback: Playback): FrameRect {
  const animation = animationOf(pack, playback.name);
  const { width, height } = pack.frame;
  return {
    x: Math.min(playback.frame, animation.frames - 1) * width,
    y: animation.row * height,
    width,
    height,
  };
}

/** The most expressive single frame, shown when motion is reduced. */
export function stillFrame(pack: PetManifest, name: string): number {
  const resolved = resolveAnimation(pack, name);
  if (resolved === 'idle') return 0;
  return Math.floor(animationOf(pack, resolved).frames / 2);
}
