import { describe, expect, it } from 'vitest';
import { Pet, SECOND } from './helpers';

const list = (pet: Pet, done: number, total: number, ts?: number) =>
  pet.send('tool_end', { tool: 'TodoWrite', signal: { todo: { done, total } }, ts });
const task = (pet: Pet, id: string, done: boolean, ts?: number) =>
  pet.send('task_update', { signal: { task: { id, done } }, ts });

describe('todo progress', () => {
  it('shows TodoWrite counts and is proud once when all are done', () => {
    const pet = new Pet();
    list(pet, 1, 3);
    expect(pet.view().todo).toEqual({ done: 1, total: 3 });
    expect(pet.view().emotion).not.toBe('proud');
    pet.wait(SECOND);
    list(pet, 3, 3);
    expect(pet.view().emotion).toBe('proud');
    const bond = pet.view().bond.value;
    pet.wait(10 * SECOND);
    list(pet, 3, 3);
    expect(pet.view().emotion).not.toBe('proud');
    expect(pet.view().bond.value).toBe(bond);
  });

  it('counts tasks one at a time by id', () => {
    const pet = new Pet();
    pet.send('prompt');
    task(pet, 'a', false);
    task(pet, 'b', false);
    task(pet, 'a', true);
    task(pet, 'a', true);
    expect(pet.view().todo).toEqual({ done: 1, total: 2 });
    task(pet, 'b', true);
    expect(pet.view().todo).toEqual({ done: 2, total: 2 });
    expect(pet.view().emotion).toBe('proud');
  });

  it('ignores older updates', () => {
    const pet = new Pet();
    pet.send('prompt');
    const early = pet.now;
    pet.wait(SECOND);
    task(pet, 'a', true);
    task(pet, 'a', false, early);
    expect(pet.view().todo).toEqual({ done: 1, total: 1 });
    list(pet, 2, 4);
    list(pet, 0, 4, early);
    expect(pet.view().todo).toEqual({ done: 2, total: 4 });
  });

  it('clears on an empty list and hides for idle sessions', () => {
    const pet = new Pet();
    pet.send('prompt');
    list(pet, 1, 2);
    list(pet, 0, 0);
    expect(pet.view().todo).toBeNull();
    pet.start({ session: 's2' });
    pet.send('task_update', { session: 's2', signal: { task: { id: 'z', done: false } } });
    expect(pet.view().todo).toBeNull();
  });
});
