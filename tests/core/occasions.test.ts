import { describe, expect, it } from 'vitest';
import type { LinePools } from '../../src/core/lines';
import { DAY, HOUR, memory, MINUTE, Pet, type Options } from './helpers';

const keys = [
  'content',
  'curious',
  'excited',
  'happy',
  'proud',
  'worried',
  'startled',
  'alert',
  'sleepy',
  'done',
  'milestone',
  'morning',
  'lateNight',
  'welcomeBack',
  'weekend',
];
/** Each pool says its own name, so tests can see which one was used. */
const named: LinePools = {
  ...Object.fromEntries(keys.map((key) => [key, { new: [key] }])),
  recap: { new: ['recap {commits}/{fixed}'] },
};

const make = (options: Options = {}) =>
  new Pet({
    lines: named,
    persisted: memory({ milestones: ['first_session', 'first_commit'] }),
    ...options,
  });
const said = (pet: Pet) => pet.view().bubble?.text ?? null;

describe('greetings', () => {
  it('says good morning once a day', () => {
    const pet = make().at('2026-11-25T08:00:00Z');
    pet.start();
    expect(said(pet)).toBe('morning');
    pet.wait(HOUR).start({ session: 's2' });
    expect(said(pet)).toBe('excited');
    pet.wait(DAY).start({ session: 's3' });
    expect(said(pet)).toBe('morning');
  });

  it('still greets in the morning after a session just past midnight', () => {
    const pet = make().at('2026-11-25T00:10:00Z');
    pet.start();
    expect(said(pet)).toBe('excited');
    pet.at('2026-11-25T09:00:00Z').start({ session: 's2' });
    expect(said(pet)).toBe('morning');
  });

  it('does not say good morning in the afternoon', () => {
    const pet = make().at('2026-11-25T15:00:00Z');
    pet.start();
    expect(said(pet)).toBe('excited');
  });

  it('uses weekend lines at the weekend', () => {
    const pet = make().at('2026-11-28T15:00:00Z');
    pet.start();
    expect(said(pet)).toBe('weekend');
  });

  it('welcomes back warmly after two or more days away', () => {
    const away = (lastDay: string) => {
      const pet = make({
        persisted: memory({ milestones: ['first_session'], streak: { days: 4, lastDay } }),
      });
      pet.start();
      return said(pet);
    };
    expect(away('2026-11-23')).toBe('welcomeBack');
    expect(away('2026-11-24')).toBe('morning');
  });
});

describe('late night', () => {
  const late = () => {
    const pet = make().at('2026-11-25T22:00:00Z');
    pet.send('prompt');
    // Keep the session alive up to local 00:40.
    for (let i = 0; i < 16; i += 1) pet.wait(10 * MINUTE).send('prompt');
    return pet;
  };

  it('offers one gentle line per night', () => {
    const pet = late();
    expect(pet.saved().lateNightDay).toBe('2026-11-26');
    const lines: (string | null)[] = [];
    for (let i = 0; i < 20; i += 1) {
      pet.wait(10 * MINUTE).send('prompt');
      lines.push(said(pet));
    }
    expect(lines).not.toContain('lateNight');
  });

  it('comes at 00:30, not before, and only for long sessions', () => {
    const pet = make().at('2026-11-25T22:00:00Z');
    pet.send('prompt');
    for (let i = 0; i < 14; i += 1) pet.wait(10 * MINUTE).send('prompt');
    expect(pet.saved().lateNightDay).toBe('');
    pet.wait(10 * MINUTE).send('prompt');
    expect(said(pet)).toBe('lateNight');

    const short = make().at('2026-11-26T01:00:00Z');
    short.send('prompt');
    short.wait(HOUR).send('prompt');
    expect(short.saved().lateNightDay).toBe('');
  });

  it('is not used up while bubbles are off', () => {
    const pet = make({ settings: { focus: true } }).at('2026-11-25T22:00:00Z');
    pet.send('prompt');
    for (let i = 0; i < 17; i += 1) pet.wait(10 * MINUTE).send('prompt');
    expect(pet.saved().lateNightDay).toBe('');
  });

  it('is over by 05:00', () => {
    const pet = make().at('2026-11-26T05:00:00Z');
    pet.send('prompt');
    for (let i = 0; i < 14; i += 1) pet.wait(10 * MINUTE).send('prompt');
    expect(pet.saved().lateNightDay).toBe('');
  });
});

describe('daily recap', () => {
  it('appears once, on the first turn_done after 17:00 with news', () => {
    const pet = make().at('2026-11-25T16:00:00Z');
    pet.failTests();
    pet.passTests();
    pet.ran({ commandClass: 'git_commit' });
    pet.wait(MINUTE).send('turn_done');
    expect(said(pet)).toMatch(/^Done in/);
    pet.at('2026-11-25T17:00:00Z').send('turn_done');
    expect(said(pet)).toBe('recap 1/1');
    pet.wait(MINUTE).send('turn_done');
    expect(said(pet)).toMatch(/^Done in/);
  });

  it('stays silent with nothing to report', () => {
    const pet = make().at('2026-11-25T18:00:00Z');
    pet.passTests();
    pet.wait(MINUTE).send('turn_done');
    expect(said(pet)).toBe('Done in 1m: 1 command, tests passed');
    expect(pet.saved().today.recapShown).toBe(false);
  });

  it('tries again later when the cooldown swallowed it', () => {
    const pet = make().at('2026-11-25T18:00:00Z');
    pet.ran({ commandClass: 'git_commit' });
    pet.send('turn_done');
    expect(pet.saved().today.recapShown).toBe(false);
    pet.wait(MINUTE).send('turn_done');
    expect(said(pet)).toBe('recap 1/0');
  });

  it('starts new counters each day', () => {
    const pet = make().at('2026-11-25T12:00:00Z');
    pet.ran({ commandClass: 'git_commit' });
    pet.wait(DAY).send('prompt');
    expect(pet.saved().today).toMatchObject({ day: '2026-11-26', commits: 0 });
  });
});
