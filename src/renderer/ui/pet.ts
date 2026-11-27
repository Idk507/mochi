// The pet on screen: sprite, animation choice, size and the calm "?" badge.
import type { PetAssets, Rect } from '../../core/ipc';
import type { PetViewState } from '../../core/types';
import { createAnimator } from '../animator';
import { accessoryBlocks } from '../logic/accessories';
import { createDirector, isCalmWait, type Scene } from '../logic/director';
import { scaleWithin } from '../logic/regions';
import { displaySize } from '../logic/scale';
import { byId } from './dom';
import { loadSheet, type LoadedSheet } from './sheet';

export function createPet(onResize: () => void) {
  const button = byId<HTMLButtonElement>('pet');
  const canvas = byId<HTMLCanvasElement>('sprite');
  const badge = byId('waiting-badge');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Linux shapes the window to the hit regions, so they must cover every drawn pixel.
  const clipsDrawing = navigator.userAgent.includes('Linux');
  const director = createDirector(Math.random);
  let assets: PetAssets | null = null;
  let sheet: LoadedSheet | null = null;
  let view: PetViewState | null = null;
  let dragging = false;
  let loads = 0;

  const scene = (): Scene | null =>
    assets && { pack: assets.manifest, view, dragging, reducedMotion: motion.matches };

  const animator = createAnimator(canvas, {
    finished: (name) => director.finished(name, Date.now()),
    stepped: (playing) => {
      const current = scene();
      const next = current && director.tick(current, playing, Date.now());
      if (next) animator.play(next);
    },
  });

  let worn = '';
  /** Dresses the sprite; redraws only when the outfit or the pet changes. */
  function dress(): void {
    const item = view?.outfit ?? null;
    const key = `${item}:${loads}`;
    if (!assets || !sheet || key === worn) return;
    worn = key;
    const { frame } = assets.manifest;
    const loaded = sheet;
    animator.setDecorator(
      item &&
        ((context, cell) => {
          const head = loaded.head(cell);
          if (!head) return;
          const sx = context.canvas.width / frame.width;
          const sy = context.canvas.height / frame.height;
          for (const block of accessoryBlocks(item, head)) {
            const x = Math.round(block.x * sx);
            const y = Math.round(block.y * sy);
            context.fillStyle = block.color;
            context.fillRect(
              x,
              y,
              Math.round((block.x + block.width) * sx) - x,
              Math.round((block.y + block.height) * sy) - y,
            );
          }
        }),
    );
  }

  function direct(): void {
    const current = scene();
    if (!current || !sheet) return;
    animator.setStill(motion.matches);
    const next = director.update(current, Date.now());
    if (next) animator.play(next);
  }

  function layout(): void {
    if (!assets) return;
    const { frame, scale, pixelArt } = assets.manifest;
    const size = displaySize(frame, scale, view?.scale ?? 1, window.devicePixelRatio, pixelArt);
    animator.resize(size);
    document.documentElement.style.setProperty('--pet-height', `${size.cssHeight}px`);
    onResize();
  }

  function render(): void {
    badge.hidden = !(view && isCalmWait(view) && !view.quiet);
    const name = assets?.manifest.name ?? 'Mochi';
    const mood = view ? `, feeling ${view.emotion}` : '';
    button.setAttribute('aria-label', `${name}${mood}. Enter opens the panel, P pets.`);
    layout();
    dress();
    direct();
  }

  motion.addEventListener('change', () => {
    animator.setStill(motion.matches);
    direct();
  });
  document.addEventListener('visibilitychange', () => animator.setPaused(document.hidden));
  window.addEventListener('resize', layout);

  return {
    button,
    async setAssets(next: PetAssets): Promise<void> {
      const load = (loads += 1);
      const loaded = await loadSheet(next);
      // A newer pet may have arrived while this one was decoding.
      if (load !== loads) return;
      assets = next;
      sheet = loaded;
      animator.setPet(next.manifest, loaded.image);
      animator.setPaused(document.hidden);
      director.reset();
      render();
    },
    setView(next: PetViewState): void {
      view = next;
      render();
    },
    setDragging(next: boolean): void {
      dragging = next;
      button.classList.toggle('dragging', next);
      direct();
    },
    /** Where the pet catches the mouse, in window coordinates. */
    hitBox(): Rect | null {
      if (!assets || !sheet) return null;
      const box = canvas.getBoundingClientRect();
      const inner = clipsDrawing ? sheet.drawnBounds : sheet.bodyBounds;
      return inner ? scaleWithin(inner, box, assets.manifest.frame) : box;
    },
    name: (): string => assets?.manifest.name ?? 'Mochi',
  };
}
