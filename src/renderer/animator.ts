// Canvas sprite player. One timer at the animation's fps; redraws only when the frame changes.
import type { PetManifest } from '../core/petpack';
import {
  frameDelayMs,
  frameRect,
  startAnimation,
  stepAnimation,
  stillFrame,
  type Playback,
} from './logic/frames';
import type { DisplaySize } from './logic/scale';

export type AnimatorEvents = {
  /** A one-shot animation ended. */
  finished(name: string): void;
  /** Called after every frame step. */
  stepped(playing: string): void;
};

/** Paints extras (accessories) over the frame just drawn. */
export type Decorator = (context: CanvasRenderingContext2D, cell: { x: number; y: number }) => void;

export function createAnimator(canvas: HTMLCanvasElement, events: AnimatorEvents) {
  const context = canvas.getContext('2d');
  let pack: PetManifest | null = null;
  let sheet: CanvasImageSource | null = null;
  let playback: Playback = { name: 'idle', frame: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let paused = false;
  let still = false;
  let drawn = '';
  let decorate: Decorator | null = null;

  function draw(): void {
    if (!context || !pack || !sheet) return;
    const rect = frameRect(pack, playback);
    const key = `${rect.x},${rect.y},${canvas.width}`;
    if (key === drawn) return;
    drawn = key;
    context.imageSmoothingEnabled = !pack.pixelArt;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
      sheet,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    decorate?.(context, rect);
  }

  function schedule(): void {
    clearTimeout(timer);
    timer = undefined;
    if (paused || still || !pack || !sheet) return;
    timer = setTimeout(advance, frameDelayMs(pack, playback.name));
  }

  function advance(): void {
    if (!pack) return;
    const step = stepAnimation(pack, playback);
    playback = step.playback;
    draw();
    schedule();
    if (step.finished) events.finished(step.finished);
    events.stepped(playback.name);
  }

  function play(name: string): void {
    if (!pack) return;
    playback = startAnimation(pack, name);
    if (still) playback.frame = stillFrame(pack, name);
    draw();
    schedule();
  }

  return {
    setDecorator(next: Decorator | null): void {
      decorate = next;
      drawn = '';
      draw();
    },
    setPet(nextPack: PetManifest, nextSheet: CanvasImageSource): void {
      pack = nextPack;
      sheet = nextSheet;
      drawn = '';
      canvas.style.imageRendering = nextPack.pixelArt ? 'pixelated' : 'auto';
      play('idle');
    },
    play,
    resize(size: DisplaySize): void {
      canvas.style.width = `${size.cssWidth}px`;
      canvas.style.height = `${size.cssHeight}px`;
      if (canvas.width !== size.backingWidth || canvas.height !== size.backingHeight) {
        canvas.width = size.backingWidth;
        canvas.height = size.backingHeight;
        drawn = '';
        draw();
      }
    },
    /** Stops the loop while the page is hidden. */
    setPaused(next: boolean): void {
      paused = next;
      schedule();
    },
    /** Reduced motion: hold one expressive frame instead of animating. */
    setStill(next: boolean): void {
      if (still === next) return;
      still = next;
      play(playback.name);
    },
  };
}
