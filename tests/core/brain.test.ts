import { describe, expect, it } from 'vitest';
import { applyEvent, applyInteraction, deriveView, tick, toPersisted } from '../../src/core/brain';
import { persistedBrainSchema } from '../../src/core/persisted';
import { memory, MINUTE, Pet } from './helpers';

describe('persistence', () => {
  it('round-trips through the schema', () => {
    const pet = new Pet();
    pet.start();
    pet.send('prompt');
    pet.send('tool_start', { tool: 'Bash' });
    pet.ran({ commandClass: 'git_commit' });
    pet.failTests();
    pet.touch('click');
    const saved = persistedBrainSchema.parse(JSON.parse(JSON.stringify(pet.saved())));
    const restored = new Pet({ persisted: saved, now: pet.now });
    expect(restored.saved()).toEqual(saved);
    expect(saved.seenProjects).toEqual(['my-app']);
    expect(saved.seenTools).toEqual(['Bash']);
  });

  it('hands out and takes in copies', () => {
    const input = memory({ milestones: ['first_session'] });
    const pet = new Pet({ persisted: input });
    input.milestones.push('tampered');
    pet.saved().milestones.push('tampered');
    expect(pet.saved().milestones).toEqual(['first_session']);
  });

  it('clamps a damaged mood', () => {
    const pet = new Pet({ persisted: memory({ mood: { valence: 9, energy: -9 } }) });
    expect(pet.saved().mood).toEqual({ valence: 1, energy: 0 });
  });

  it('bounds what it remembers seeing', () => {
    const seenProjects = Array.from({ length: 200 }, (_, i) => `p${i}`);
    const pet = new Pet({ persisted: memory({ seenProjects }) });
    pet.send('prompt');
    expect(pet.saved().seenProjects).toHaveLength(200);
    expect(pet.saved().seenProjects.at(-1)).toBe('my-app');
  });
});

describe('purity', () => {
  it('never changes the state it is given', () => {
    const pet = new Pet();
    pet.start();
    pet.send('prompt');
    pet.send('task_update', { signal: { task: { id: 'a', done: false } } });
    pet.send('tool_start', { tool: 'Bash' });
    const before = pet.brain;
    const frozen = structuredClone(before);
    pet.wait(20 * MINUTE);
    applyEvent(before, pet.event('needs_input'), pet.ctx());
    applyEvent(
      before,
      pet.event('task_update', { signal: { task: { id: 'a', done: true } } }),
      pet.ctx(),
    );
    applyInteraction(before, 'pet', pet.ctx());
    tick(before, pet.ctx());
    deriveView(before, pet.ctx());
    toPersisted(before);
    expect(before).toEqual(frozen);
  });

  it('gives the same answers for the same inputs', () => {
    const run = () => {
      const pet = new Pet();
      pet.start();
      pet.wait(MINUTE).failTests();
      pet.wait(MINUTE).send('turn_done');
      return pet.view();
    };
    expect(run()).toEqual(run());
  });

  it('carries settings into the view', () => {
    const view = new Pet({ settings: { petId: 'pip', scale: 1.5, opacity: 0.5 } }).view();
    expect(view).toMatchObject({
      petId: 'pip',
      scale: 1.5,
      opacity: 0.5,
      quiet: false,
      focus: false,
      activity: 'idle',
      headline: null,
      sessions: [],
      todo: null,
      bubble: null,
    });
  });
});
