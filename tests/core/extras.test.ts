// Wardrobe unlocks and the focus timer.
import { describe, expect, it } from 'vitest';
import * as brain from '../../src/core/brain';
import { FOCUS_TIMER } from '../../src/core/config';
import { linePoolsSchema } from '../../src/core/lines';
import en from '../../src/core/lines/en.json';
import { DEFAULT_PERSONALITY } from '../../src/core/petpack';
import { DEFAULT_SETTINGS, settingsSchema, type Settings } from '../../src/core/settings';
import type { BrainContext } from '../../src/core/types';
import { chooseOutfit, ITEM_IDS, wardrobe } from '../../src/core/wardrobe';

const NOON = Date.UTC(2026, 5, 10, 12);
const context = (now: number, settings: Partial<Settings> = {}): BrainContext => ({
  now,
  rng: () => 0.5,
  utcOffsetMinutes: 0,
  personality: DEFAULT_PERSONALITY,
  lines: linePoolsSchema.parse(en),
  settings: { ...DEFAULT_SETTINGS, ...settings },
});

const unlocked = (bond: number, milestones: string[] = []) =>
  wardrobe({ bond, milestones })
    .filter((item) => item.unlocked)
    .map((item) => item.id);

describe('wardrobe', () => {
  it('starts with two items and earns the rest', () => {
    expect(unlocked(0)).toEqual(['headphones', 'beanie']);
    expect(unlocked(20)).toContain('flower');
    expect(unlocked(0, ['first_commit', 'green_after_fails', 'tests_100'])).toEqual(
      expect.arrayContaining(['party-hat', 'halo', 'wizard-hat']),
    );
    expect(unlocked(80)).toContain('crown');
    expect(wardrobe({ bond: 100, milestones: [] }).map((item) => item.id)).toEqual(ITEM_IDS);
  });

  it('never wears an item that is not earned', () => {
    const items = wardrobe({ bond: 0, milestones: [] });
    const june = { focusing: false, month: 6 };
    expect(chooseOutfit('crown', items, june)).toBeNull();
    expect(chooseOutfit('beanie', items, june)).toBe('beanie');
    expect(chooseOutfit('none', items, { focusing: true, month: 1 })).toBeNull();
  });

  it('dresses for the moment on auto', () => {
    const items = wardrobe({ bond: 0, milestones: [] });
    expect(chooseOutfit('auto', items, { focusing: true, month: 1 })).toBe('headphones');
    for (const month of [12, 1, 2]) {
      expect(chooseOutfit('auto', items, { focusing: false, month })).toBe('beanie');
    }
    expect(chooseOutfit('auto', items, { focusing: false, month: 6 })).toBeNull();
  });

  it('gives older saved settings the new defaults instead of rejecting them', () => {
    const old: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const key of ['sounds', 'effects', 'outfit']) delete old[key];
    expect(settingsSchema.parse(old)).toMatchObject({
      sounds: false,
      effects: true,
      outfit: 'auto',
    });
  });
});

describe('focus timer', () => {
  const start = (minutes: number) =>
    brain.startTimer(brain.createBrain(null, context(NOON)), minutes, context(NOON));

  it('counts down, wears headphones and hushes small talk', () => {
    const running = start(25);
    const view = brain.deriveView(running, context(NOON + 1000));
    expect(view.timer).toEqual({ minutes: 25, endsAt: NOON + 25 * 60_000 });
    expect(view.outfit).toBe('headphones');
    const touched = brain.applyInteraction(running, 'click', context(NOON + 60_000)).brain;
    expect(brain.deriveView(touched, context(NOON + 60_000)).bubble).toBeNull();
  });

  it('keeps lengths within limits', () => {
    expect(brain.deriveView(start(0), context(NOON)).timer?.minutes).toBe(1);
    expect(brain.deriveView(start(999), context(NOON)).timer?.minutes).toBe(FOCUS_TIMER.maxMinutes);
  });

  it('celebrates once when it ends', () => {
    const later = context(NOON + 60_000);
    const first = brain.tick(start(1), later);
    expect(first.effects).toMatchObject([{ reason: 'timer' }]);
    const view = brain.deriveView(first.brain, later);
    expect(view.timer).toBeNull();
    expect(view.emotion).toBe('proud');
    expect(view.bubble?.kind).toBe('done');
    expect(brain.tick(first.brain, context(NOON + 61_000)).effects).toEqual([]);
  });

  it('can be stopped early without a fuss', () => {
    const stopped = brain.stopTimer(start(25));
    expect(brain.deriveView(stopped, context(NOON + 1000)).timer).toBeNull();
    expect(brain.tick(stopped, context(NOON + 26 * 60_000)).effects).toEqual([]);
    expect(brain.stopTimer(stopped)).toBe(stopped);
  });

  it('says nothing at all in quiet mode', () => {
    const quiet = context(NOON, { quiet: true });
    const running = brain.startTimer(brain.createBrain(null, quiet), 1, quiet);
    const done = brain.tick(running, context(NOON + 60_000, { quiet: true }));
    expect(brain.deriveView(done.brain, quiet).bubble).toBeNull();
  });
});
