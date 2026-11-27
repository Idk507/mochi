import { describe, expect, it } from 'vitest';
import { bondView, grantBond } from '../../src/core/bond';
import { earnMilestones } from '../../src/core/milestones';
import { DAY, HOUR, memory, MINUTE, Pet } from './helpers';

describe('bond', () => {
  it('gives more for the first session of the day', () => {
    const pet = new Pet();
    pet.start();
    expect(pet.view().bond.value).toBe(1);
    pet.start({ session: 's2' });
    expect(pet.view().bond.value).toBe(1.2);
    pet.wait(DAY).start({ session: 's3' });
    expect(pet.view().bond.value).toBe(2.2);
  });

  it('caps gains at 5 a day and starts again the next day', () => {
    const pet = new Pet();
    for (let i = 0; i < 40; i += 1) pet.ran({ commandClass: 'git_commit' });
    expect(pet.view().bond.value).toBe(5);
    pet.wait(DAY).ran({ commandClass: 'git_commit' });
    expect(pet.view().bond.value).toBe(5.5);
  });

  it('does not reset the cap when the clock goes back a day', () => {
    const pet = new Pet();
    for (let i = 0; i < 20; i += 1) pet.ran({ commandClass: 'git_commit' });
    pet.wait(-DAY).ran({ commandClass: 'git_commit' });
    expect(pet.view().bond.value).toBe(5);
  });

  it('counts one click and two pets a day', () => {
    const pet = new Pet();
    for (let i = 0; i < 5; i += 1) pet.touch('click');
    expect(pet.view().bond.value).toBe(0.1);
    for (let i = 0; i < 5; i += 1) pet.touch('pet');
    expect(pet.view().bond.value).toBe(0.5);
    pet.wait(DAY).touch('click');
    expect(pet.view().bond.value).toBe(0.6);
  });

  it('does not use up a click when the cap left no room', () => {
    const pet = new Pet();
    for (let i = 0; i < 20; i += 1) pet.ran({ commandClass: 'git_commit' });
    pet.touch('click');
    expect(pet.saved().bondDay.clicks).toBe(0);
  });

  it('never exceeds 100 and never goes down', () => {
    expect(grantBond(memory({ bond: 99.9 }), 3).bond).toBe(100);
    expect(grantBond(memory({ bond: 50 }), -3).bond).toBe(50);
    const pet = new Pet({ persisted: memory({ bond: 42 }) });
    pet.failTests();
    pet.failTests();
    pet.touch('drag_start');
    pet.wait(90 * DAY).tick();
    pet.send('prompt');
    expect(pet.view().bond.value).toBe(42);
  });

  it.each([
    [0, 'new', 'New friend', false],
    [19.9, 'new', 'New friend', false],
    [20, 'buddy', 'Buddy', false],
    [50, 'partner', 'Partner', true],
    [80, 'best', 'Best friend', true],
  ] as const)('maps %s to %s', (bond, level, levelName, dance) => {
    expect(bondView(bond)).toEqual({ value: bond, level, levelName });
    const view = new Pet({ persisted: memory({ bond }) }).view();
    expect(view.danceUnlocked).toBe(dance);
  });
});

describe('streak', () => {
  it('counts consecutive local days across midnight', () => {
    const pet = new Pet().at('2026-11-25T23:59:00Z');
    pet.send('prompt');
    pet.wait(2 * MINUTE).send('prompt');
    expect(pet.view().streakDays).toBe(2);
    pet.wait(HOUR).send('prompt');
    expect(pet.view().streakDays).toBe(2);
  });

  it('uses the local day, not the UTC day', () => {
    // 18:00Z and 19:00Z are the same UTC day but straddle midnight in India.
    const india = new Pet({ offset: 330 }).at('2026-11-25T18:00:00Z');
    india.send('prompt');
    india.wait(HOUR).send('prompt');
    expect(india.view().streakDays).toBe(2);
    const utc = new Pet().at('2026-11-25T18:00:00Z');
    utc.send('prompt');
    utc.wait(HOUR).send('prompt');
    expect(utc.view().streakDays).toBe(1);
  });

  it('works west of UTC', () => {
    const pet = new Pet({ offset: -480 }).at('2026-11-26T07:30:00Z');
    pet.send('prompt');
    pet.wait(HOUR).send('prompt');
    expect(pet.saved().streak).toEqual({ days: 2, lastDay: '2026-11-26' });
  });

  it('restarts after a gap without touching bond, and ignores earlier days', () => {
    const pet = new Pet({
      persisted: memory({ bond: 30, streak: { days: 9, lastDay: '2026-11-20' } }),
    });
    pet.send('prompt');
    expect(pet.view()).toMatchObject({ streakDays: 1, bond: { value: 30 } });
    pet.wait(-DAY).send('prompt');
    expect(pet.saved().streak.lastDay).toBe('2026-11-25');
  });

  it('is not advanced by other events', () => {
    const pet = new Pet();
    pet.send('turn_done');
    pet.send('session_start', { signal: { source: 'clear' } });
    expect(pet.view().streakDays).toBe(0);
  });
});

describe('milestones', () => {
  it('stores each one once', () => {
    const pet = new Pet();
    pet.start();
    pet.ran({ commandClass: 'git_commit' });
    pet.ran({ commandClass: 'git_commit' });
    pet.start({ session: 's2' });
    expect(pet.saved().milestones).toEqual(['first_session', 'first_commit']);
  });

  it('celebrates with a milestone bubble, even during the cooldown', () => {
    const pet = new Pet({ persisted: memory({ milestones: ['first_session'] }) });
    pet.failTests();
    pet.ran({ commandClass: 'git_commit' });
    expect(pet.view().bubble?.kind).toBe('milestone');
    pet.wait(MINUTE).ran({ commandClass: 'git_commit' });
    expect(pet.view().bubble?.kind).toBe('speech');
  });

  it('marks passing test runs and long streaks', () => {
    const base = memory();
    const reached = earnMilestones(
      {
        ...base,
        stats: { ...base.stats, testsPassed: 1000 },
        streak: { days: 30, lastDay: '2026-11-25' },
      },
      false,
    );
    expect(reached.earned).toEqual([
      'tests_10',
      'tests_100',
      'tests_1000',
      'streak_7',
      'streak_30',
    ]);
    const pet = new Pet();
    for (let i = 0; i < 9; i += 1) pet.passTests();
    expect(pet.saved().milestones).not.toContain('tests_10');
    pet.passTests();
    expect(pet.saved().milestones).toContain('tests_10');
  });

  it('celebrates the first green after three failures in a row', () => {
    const pet = new Pet();
    pet.failTests();
    pet.failTests();
    pet.passTests();
    pet.ran({ buildResult: 'fail' });
    pet.failTests();
    pet.ran({ commandClass: 'build', buildResult: 'fail', failed: true });
    expect(pet.saved().milestones).not.toContain('green_after_fails');
    pet.ran({ commandClass: 'build', buildResult: 'pass' });
    expect(pet.saved().milestones).toContain('green_after_fails');
    expect(pet.saved().failRun).toBe(0);
  });
});
