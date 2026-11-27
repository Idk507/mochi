import { describe, expect, it } from 'vitest';
import { memory, MINUTE, Pet, SECOND } from './helpers';

const emotion = (pet: Pet) => pet.view().emotion;
/** A pet at rest whose project and tools are already familiar. */
const settled = () =>
  new Pet({
    persisted: memory({
      mood: { valence: 0.3, energy: 0.5 },
      seenProjects: ['my-app'],
      seenTools: ['Bash', 'Edit'],
    }),
    personality: { cheer: 0.5, energy: 0.5 },
  });

describe('stimuli', () => {
  it.each([
    ['prompt', {}, 0.02, 0.1],
    ['tool_start', { tool: 'Edit' }, 0, 0.05],
    ['turn_done', {}, 0.05, -0.05],
    ['needs_input', {}, 0, 0.2],
    ['tool_start', { tool: 'Bash', signal: { commandClass: 'dangerous' } }, -0.0375, 0.3],
  ] as const)('applies %s', (kind, extra, valence, energy) => {
    const pet = settled();
    pet.send(kind, extra);
    expect(pet.view().mood.valence).toBeCloseTo(0.3 + valence);
    expect(pet.view().mood.energy).toBeCloseTo(0.5 + energy);
  });

  it('is excited by startup and resume but not by clear or fork', () => {
    for (const source of ['startup', 'resume'] as const) {
      const pet = settled();
      pet.send('session_start', { signal: { source } });
      expect(emotion(pet)).toBe('excited');
    }
    for (const source of ['clear', 'fork'] as const) {
      const pet = settled();
      pet.send('session_start', { signal: { source } });
      expect(emotion(pet)).toBe('content');
      expect(pet.view().bond.value).toBe(0);
      expect(pet.view().stats.sessions).toBe(0);
    }
  });

  it('counts only startups as sessions', () => {
    const pet = new Pet();
    pet.start();
    pet.send('session_start', { session: 's2', signal: { source: 'resume' } });
    pet.send('session_start', { session: 's3' });
    expect(pet.view().stats.sessions).toBe(2);
  });

  it('is happy on a pass, and relieved only after a failure', () => {
    const pet = settled();
    pet.passTests();
    expect(emotion(pet)).toBe('happy');
    pet.wait(MINUTE).failTests();
    expect(emotion(pet)).toBe('worried');
    pet.wait(MINUTE).passTests();
    expect(emotion(pet)).toBe('relieved');
    pet.wait(MINUTE).passTests();
    expect(emotion(pet)).toBe('happy');
    expect(pet.view().stats).toMatchObject({ testsPassed: 3, testsFailed: 1 });
    expect(pet.saved().today.testsFixed).toBe(1);
  });

  it('remembers the failure across a restart', () => {
    const pet = new Pet({ persisted: memory({ lastTestFailed: true }) });
    pet.passTests();
    expect(emotion(pet)).toBe('relieved');
  });

  it('turns sad after three failures within ten minutes', () => {
    const pet = settled();
    pet.failTests();
    pet.wait(MINUTE).ran({ buildResult: 'fail' });
    expect(emotion(pet)).toBe('worried');
    pet.wait(MINUTE).send('tool_end', { tool: 'Edit', signal: { failed: true } });
    expect(emotion(pet)).toBe('sad');
  });

  it('forgets old failures', () => {
    const pet = settled();
    pet.failTests();
    pet.wait(MINUTE).failTests();
    pet.wait(10 * MINUTE).failTests();
    expect(emotion(pet)).toBe('worried');
  });

  it('worries about a build failure and an API error', () => {
    const build = settled();
    build.ran({ commandClass: 'build', buildResult: 'fail', failed: true });
    expect(emotion(build)).toBe('worried');
    const api = settled();
    api.send('turn_done', { signal: { failed: true } });
    expect(emotion(api)).toBe('worried');
    expect(api.view().bond.value).toBe(0);
  });

  it.each(['git_commit', 'git_push'] as const)('is proud of a successful %s only', (cls) => {
    const pet = settled();
    pet.send('tool_start', { tool: 'Bash', signal: { commandClass: cls } });
    pet.ran({ commandClass: cls, failed: true });
    expect(emotion(pet)).toBe('worried');
    pet.ran({ commandClass: cls, failed: true, interrupted: true });
    expect(pet.view().stats.commits).toBe(0);
    pet.wait(MINUTE).ran({ commandClass: cls });
    expect(emotion(pet)).toBe('proud');
    expect(pet.view().stats.commits).toBe(cls === 'git_commit' ? 1 : 0);
  });

  it('is startled by a dangerous command', () => {
    const pet = settled();
    pet.send('tool_start', { tool: 'Bash', signal: { commandClass: 'dangerous' } });
    expect(emotion(pet)).toBe('startled');
    expect(emotion(pet.wait(SECOND))).toBe('focused');
  });
});

describe('sleep', () => {
  it('falls asleep after 15 idle minutes', () => {
    const pet = settled();
    pet.send('turn_done');
    expect(emotion(pet.wait(15 * MINUTE - 1))).toBe('content');
    expect(emotion(pet.wait(1))).toBe('sleepy');
    expect(pet.wait(20 * MINUTE).view().mood.energy).toBeLessThan(0.15);
  });

  it('says so once when it dozes off', () => {
    const pet = new Pet();
    pet.tick();
    expect(pet.view().bubble).toBeNull();
    pet.wait(15 * MINUTE).tick();
    expect(pet.view().bubble?.text).toBeTruthy();
    pet.wait(MINUTE).tick();
    expect(pet.view().bubble).toBeNull();
  });

  it('wakes startled and then happy', () => {
    const pet = settled();
    pet.wait(30 * MINUTE).send('prompt');
    expect(emotion(pet)).toBe('startled');
    expect(emotion(pet.wait(SECOND))).toBe('happy');
    expect(emotion(pet.wait(3 * SECOND))).toBe('curious');
  });

  it('wakes into the feeling the event deserves', () => {
    const pet = settled();
    pet.wait(30 * MINUTE).ran({ commandClass: 'git_commit' });
    expect(emotion(pet.wait(SECOND))).toBe('proud');
  });

  it('stays alert, not asleep, while a session waits', () => {
    const pet = settled();
    pet.send('needs_input');
    pet.wait(20 * MINUTE).tick();
    expect(emotion(pet)).toBe('alert');
    expect(pet.view().bubble).toBeNull();
    pet.send('prompt');
    expect(emotion(pet)).toBe('curious');
  });
});

describe('interactions', () => {
  it.each([
    ['click', 'happy'],
    ['pet', 'loved'],
    ['drag_start', 'startled'],
  ] as const)('%s feels %s', (interaction, expected) => {
    const pet = settled();
    pet.touch(interaction);
    expect(emotion(pet)).toBe(expected);
    expect(pet.view().bubble).not.toBeNull();
  });

  it('only notices a hover, and ignores drag_end', () => {
    const pet = settled();
    pet.touch('hover');
    pet.touch('drag_end');
    expect(emotion(pet)).toBe('content');
    expect(pet.view().bond.value).toBe(0);
    expect(pet.view().bubble).toBeNull();
  });

  it('is not woken by a hover but is by a click', () => {
    const pet = settled();
    pet.wait(30 * MINUTE).touch('hover');
    expect(emotion(pet)).toBe('sleepy');
    pet.touch('click');
    expect(emotion(pet)).toBe('happy');
    expect(emotion(pet.wait(5 * SECOND))).toBe('content');
  });
});
