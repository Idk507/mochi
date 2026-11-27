// Bond: grows slowly, capped per local day, never goes down.
import { BOND } from './config';
import type { PersistedBrain } from './persisted';
import type { BondView } from './types';

const round = (value: number): number => Math.round(value * 1000) / 1000;

/** Starts new daily counters. A clock that moves backwards does not reset the cap. */
export function rollBondDay(saved: PersistedBrain, day: string): PersistedBrain {
  if (day <= saved.bondDay.day) return saved;
  return { ...saved, bondDay: { day, gained: 0, clicks: 0, pets: 0 } };
}

export function grantBond(saved: PersistedBrain, amount: number): PersistedBrain {
  const room = Math.min(BOND.dailyCap - saved.bondDay.gained, BOND.max - saved.bond);
  const gain = Math.max(0, Math.min(amount, room));
  if (gain === 0) return saved;
  return {
    ...saved,
    bond: round(saved.bond + gain),
    bondDay: { ...saved.bondDay, gained: round(saved.bondDay.gained + gain) },
  };
}

/** Clicks and pets only count towards bond a limited number of times a day. */
export function grantTouchBond(
  saved: PersistedBrain,
  touch: 'clicks' | 'pets',
  amount: number,
): PersistedBrain {
  const limit = touch === 'clicks' ? BOND.clicksPerDay : BOND.petsPerDay;
  if (saved.bondDay[touch] >= limit) return saved;
  const granted = grantBond(saved, amount);
  if (granted === saved) return saved;
  return { ...granted, bondDay: { ...granted.bondDay, [touch]: saved.bondDay[touch] + 1 } };
}

export function bondView(value: number): BondView {
  let level: (typeof BOND.levels)[number] = BOND.levels[0];
  for (const candidate of BOND.levels) {
    if (value >= candidate.min) level = candidate;
  }
  return { value, level: level.id, levelName: level.name };
}
