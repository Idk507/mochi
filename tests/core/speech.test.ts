import { describe, expect, it } from 'vitest';
import { dismissBubble } from '../../src/core/brain';
import { cooldownMs, fill, fillable, pickLine, poolFor } from '../../src/core/speech';
import { memory, MINUTE, Pet, SECOND } from './helpers';

/** A reproducible generator for tests. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

describe('cooldown', () => {
  it('scales with chattiness', () => {
    expect(cooldownMs(0)).toBe(40 * SECOND);
    expect(cooldownMs(0.5)).toBe(20 * SECOND);
    expect(cooldownMs(1)).toBe(12 * SECOND);
  });

  it.each([
    [0, 40],
    [0.5, 20],
    [1, 12],
  ])('is honoured at chattiness %s', (chattiness, seconds) => {
    const pet = new Pet({ personality: { chattiness } });
    pet.touch('click');
    const first = pet.view().bubble?.id;
    pet.wait(seconds * SECOND - 1).touch('click');
    expect(pet.view().bubble).toBeNull();
    pet.wait(1).touch('click');
    expect(pet.view().bubble?.id).not.toBe(first);
  });

  it('is bypassed by alerts, which stay until nothing is waiting', () => {
    const pet = new Pet();
    pet.touch('click');
    pet.send('needs_input');
    expect(pet.view().bubble?.kind).toBe('alert');
    expect(pet.wait(29 * SECOND).view().bubble?.kind).toBe('alert');
    pet.send('prompt');
    expect(pet.view().bubble?.kind).not.toBe('alert');
  });

  it('expires an alert after 30 seconds', () => {
    const pet = new Pet();
    pet.send('needs_input');
    expect(pet.wait(30 * SECOND).view().bubble).toBeNull();
  });

  it('keeps the alert while another session still waits, and never talks over it', () => {
    const pet = new Pet({ persisted: memory() });
    pet.send('needs_input');
    pet.send('needs_input', { session: 's2' });
    const alert = pet.view().bubble?.id;
    pet.send('prompt');
    pet.touch('click');
    pet.ran({ commandClass: 'git_commit' }, { session: 's3' });
    expect(pet.view().bubble?.id).toBe(alert);
    pet.send('prompt', { session: 's2' });
    expect(pet.view().bubble?.kind).not.toBe('alert');
  });

  it('shows ordinary bubbles for 4 to 6 seconds', () => {
    for (const value of [0, 0.5, 0.999]) {
      const pet = new Pet({ rng: () => value });
      pet.touch('click');
      const life = pet.view().bubble!.expiresAt - pet.now;
      expect(life).toBeGreaterThanOrEqual(4000);
      expect(life).toBeLessThanOrEqual(6000);
      expect(pet.wait(life).view().bubble).toBeNull();
    }
  });
});

describe('modes', () => {
  it('says nothing at all in quiet mode', () => {
    const pet = new Pet({ settings: { quiet: true } });
    pet.start();
    pet.wait(MINUTE).send('needs_input');
    pet.wait(MINUTE).send('turn_done');
    pet.touch('pet');
    pet.wait(20 * MINUTE).tick();
    expect(pet.view().bubble).toBeNull();
    expect(pet.saved().recentLines).toEqual([]);
  });

  it('allows only alert and done bubbles in focus mode', () => {
    const pet = new Pet({ settings: { focus: true } });
    pet.start();
    pet.touch('click');
    pet.ran({ commandClass: 'git_commit' });
    expect(pet.view().bubble).toBeNull();
    pet.send('needs_input');
    expect(pet.view().bubble?.kind).toBe('alert');
    pet.wait(MINUTE).send('turn_done');
    expect(pet.view().bubble?.kind).toBe('done');
  });

  it('hides a bubble as soon as a mode is switched on', () => {
    const pet = new Pet();
    pet.touch('click');
    pet.settings = { ...pet.settings, quiet: true };
    expect(pet.view().bubble).toBeNull();
    pet.settings = { ...pet.settings, quiet: false, focus: true };
    expect(pet.view().bubble).toBeNull();
  });
});

describe('line choice', () => {
  const pool = Array.from({ length: 12 }, (_, i) => `line ${i}`);

  it('never repeats the last ten lines of a pool', () => {
    const rng = seeded(7);
    const history: string[] = [];
    for (let i = 0; i < 300; i += 1) {
      const line = pickLine(pool, history, rng)!;
      expect(history.slice(-10)).not.toContain(line);
      history.push(line);
    }
  });

  it('uses a shorter window for small pools', () => {
    expect(pickLine(['a', 'b', 'c'], ['a', 'b'], () => 0)).toBe('c');
    expect(pickLine(['a', 'b'], ['b', 'x'], () => 0.99)).toBe('a');
    expect(pickLine(['a'], ['a'], () => 0)).toBe('a');
    expect(pickLine([], [], () => 0)).toBeNull();
  });

  it('never repeats within the window through the brain, across restarts', () => {
    let pet = new Pet({ rng: seeded(3) });
    const heard: string[] = [];
    for (let i = 0; i < 60; i += 1) {
      pet.wait(MINUTE).touch('click');
      const text = pet.view().bubble!.text;
      expect(heard.slice(-10)).not.toContain(text);
      heard.push(text);
      if (i % 7 === 0) pet = new Pet({ rng: pet.rng, now: pet.now, persisted: pet.saved() });
    }
  });

  it('adds pools as the bond grows', () => {
    const lines = { happy: { new: ['n'], buddy: ['b'], partner: ['p'], best: ['x', 'n'] } };
    expect(poolFor(lines, 'happy', 'new')).toEqual(['n']);
    expect(poolFor(lines, 'happy', 'partner')).toEqual(['n', 'b', 'p']);
    expect(poolFor(lines, 'happy', 'best')).toEqual(['n', 'b', 'p', 'x']);
    expect(poolFor(lines, 'missing', 'best')).toEqual([]);
  });

  it('fills placeholders and skips lines it cannot fill', () => {
    const vars = { project: 'app', userName: '', done: 0 };
    expect(fill('{done} in {project}', vars)).toBe('0 in app');
    for (const line of ['Hi {userName}', '{tool}!', '{mystery}', '{toString}']) {
      expect(fillable(line, vars)).toBe(false);
    }
  });

  it('uses the user name only when set', () => {
    const lines = { happy: { new: ['Hi {userName}!', 'Hi!'] } };
    const say = (userName: string) => {
      const pet = new Pet({ lines, settings: { userName } });
      pet.touch('click');
      return pet.view().bubble?.text;
    };
    expect(say('  ')).toBe('Hi!');
    expect(say(' Sam ')).toBe('Hi Sam!');
  });

  it('never emits an unfilled placeholder', () => {
    const pet = new Pet({ rng: seeded(11), persisted: memory({ bond: 90 }) });
    const kinds = ['session_start', 'prompt', 'tool_start', 'needs_input', 'turn_done'] as const;
    for (let i = 0; i < 400; i += 1) {
      pet.wait(MINUTE).send(kinds[i % kinds.length]!);
      expect(pet.view().bubble?.text ?? '').not.toMatch(/[{}]/);
      pet.ran({ commandClass: 'git_commit' });
      expect(pet.view().bubble?.text ?? '').not.toMatch(/[{}]/);
    }
  });

  it('stays silent when a pool is empty', () => {
    const pet = new Pet({ lines: {} });
    pet.send('needs_input');
    expect(pet.view().bubble).toBeNull();
  });

  it('keeps a bounded history of templates, not filled text', () => {
    const pet = new Pet({ lines: { alert: { new: ['Look at {project}'] } } });
    for (let i = 0; i < 70; i += 1) pet.send('needs_input', { session: `s${i}` });
    expect(pet.saved().recentLines).toHaveLength(60);
    expect(pet.saved().recentLines[0]).toBe('Look at {project}');
  });

  it('offers a focused line for an edit after a long silence', () => {
    const lines = { focused: { new: ['hum'] } };
    const pet = new Pet({ lines, persisted: memory({ seenTools: ['Edit'] }) });
    pet.send('tool_start', { tool: 'Edit' });
    expect(pet.view().bubble?.text).toBe('hum');
    pet.wait(MINUTE).send('tool_start', { tool: 'Edit' });
    expect(pet.view().bubble).toBeNull();
    pet.wait(5 * MINUTE).send('tool_start', { tool: 'Edit' });
    expect(pet.view().bubble?.text).toBe('hum');
  });
});

describe('dismissing', () => {
  it('removes only the named bubble', () => {
    const pet = new Pet();
    pet.touch('click');
    const { id } = pet.view().bubble!;
    expect(dismissBubble(pet.brain, 'other')).toBe(pet.brain);
    pet.brain = dismissBubble(pet.brain, id);
    expect(pet.view().bubble).toBeNull();
  });
});
