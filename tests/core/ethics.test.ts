import { describe, expect, it } from 'vitest';
import { BOND_LEVEL_IDS, linePoolsSchema, OCCASION_KEYS } from '../../src/core/lines';
import en from '../../src/core/lines/en.json';
import { EMOTIONS } from '../../src/core/types';
import { DAY, memory, MINUTE, Pet } from './helpers';

const allLines = Object.values(linePoolsSchema.parse(en)).flatMap((levels) =>
  BOND_LEVEL_IDS.flatMap((level) => levels[level] ?? []),
);

const GUILT = [
  /miss(ed)? you/,
  /lonely|alone/,
  /abandon|neglect|forg[eo]t (about )?me/,
  /you left|you were gone|where (were|have) you/,
  /so long|too long|at last|finally/,
  /(don'?t|please).*(leave|go\b)/,
  /\bcome back|stay with me/,
  /your fault|you broke|you failed|you (should|must|need to)\b/,
  /should (have|be)|go to bed|stop working/,
  /disappoint|hungry|starv|dying|\bdie\b|\bbeg\b|\bsorry\b|blame|shame|lazy/,
  /wrong again|again\?/,
];

describe('default lines', () => {
  it('are valid, short and free of guilt', () => {
    for (const line of allLines) {
      expect(line.length, line).toBeLessThanOrEqual(60);
      for (const phrase of GUILT) expect(line.toLowerCase()).not.toMatch(phrase);
    }
  });

  it('has at least 12 lines per emotion for a new friend', () => {
    for (const emotion of EMOTIONS) {
      expect(en[emotion].new.length, emotion).toBeGreaterThanOrEqual(12);
    }
  });

  it('has every occasion pool and extras at higher levels', () => {
    const pools = linePoolsSchema.parse(en);
    for (const key of [...EMOTIONS, ...OCCASION_KEYS]) {
      for (const level of BOND_LEVEL_IDS) {
        expect(pools[key]?.[level]?.length, `${key}.${level}`).toBeGreaterThan(0);
      }
    }
  });

  it('has no duplicates and only known placeholders', () => {
    expect(new Set(allLines).size).toBe(allLines.length);
    const known = /\{(project|tool|done|total|streak|userName|commits|fixed)\}/g;
    for (const line of allLines) expect(line.replace(known, '')).not.toMatch(/[{}]/);
  });
});

describe('absence', () => {
  it('never costs bond, mood or kindness', () => {
    const persisted = memory({
      bond: 55,
      mood: { valence: 0.4, energy: 0.5 },
      milestones: ['first_session'],
      streak: { days: 12, lastDay: '2026-11-25' },
    });
    const pet = new Pet({ persisted });
    pet.wait(30 * DAY).tick();
    expect(pet.view().bond.value).toBe(55);
    expect(['sad', 'worried']).not.toContain(pet.view().emotion);
    pet.wait(MINUTE).start();
    expect(pet.view().bond.value).toBe(56);
    expect(pet.view().mood.valence).toBeGreaterThan(0);
    expect(['sad', 'worried']).not.toContain(pet.view().emotion);
    expect(en.welcomeBack.new.concat(en.welcomeBack.buddy, en.welcomeBack.partner)).toContain(
      pet.view().bubble?.text,
    );
  });
});
