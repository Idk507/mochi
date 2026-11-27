// Draws particles around the pet. The frame loop runs only while something is in the air.
import type { EffectName } from '../logic/cues';
import { burst, step, type Particle } from '../logic/particles';
import { byId } from './dom';

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

function paint(context: CanvasRenderingContext2D, p: Particle): void {
  const fade = Math.min(1, (p.life - p.age) * 3);
  context.globalAlpha = Math.max(0, fade);
  context.fillStyle = p.color;
  const box = (x: number, y: number, w: number, h: number) =>
    context.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  if (p.shape === 'square') box(p.x, p.y, p.size, p.size * 0.7);
  else if (p.shape === 'drop') box(p.x, p.y, 2, p.size);
  else if (p.shape === 'spark') {
    box(p.x - p.size, p.y, p.size * 2 + 1, 1.5);
    box(p.x, p.y - p.size, 1.5, p.size * 2 + 1);
  } else if (p.shape === 'cloud') {
    box(p.x - p.size / 2, p.y - 6, p.size, 12);
    box(p.x - p.size / 3, p.y - 13, p.size / 2, 9);
    box(p.x - p.size / 2 - 5, p.y - 2, p.size + 10, 6);
  } else {
    const unit = p.size / HEART[0]!.length;
    HEART.forEach((row, dy) =>
      [...row].forEach((cell, dx) => {
        if (cell === '#') box(p.x + dx * unit, p.y + dy * unit, unit, unit);
      }),
    );
  }
}

export function createEffects() {
  const canvas = byId<HTMLCanvasElement>('effects');
  const context = canvas.getContext('2d');
  let particles: Particle[] = [];
  let last = 0;
  let running = false;

  function frame(now: number): void {
    if (!context) return;
    particles = step(particles, Math.min(0.05, (now - last) / 1000));
    last = now;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const particle of particles) if (particle.age >= 0) paint(context, particle);
    running = particles.length > 0;
    canvas.hidden = !running;
    if (running) requestAnimationFrame(frame);
  }

  return {
    play(effect: EffectName): void {
      if (document.hidden) return;
      particles = [...particles, ...burst(effect, Math.random, canvas)].slice(-120);
      canvas.hidden = false;
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    },
  };
}
