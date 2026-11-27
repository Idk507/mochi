// Accessories: what exists, how each is earned, and which one the pet wears right now.
// Earned items are never taken away (golden rule 4).

export const ITEM_IDS = [
  'headphones',
  'beanie',
  'flower',
  'party-hat',
  'halo',
  'wizard-hat',
  'crown',
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

export const OUTFIT_CHOICES = ['auto', 'none', ...ITEM_IDS] as const;
export type OutfitChoice = (typeof OUTFIT_CHOICES)[number];

type Progress = { bond: number; milestones: readonly string[] };

type Item = { name: string; hint: string; earned: (progress: Progress) => boolean };

const milestone = (id: string) => (progress: Progress) => progress.milestones.includes(id);

const ITEMS: Record<ItemId, Item> = {
  headphones: { name: 'Headphones', hint: 'Yours from day one', earned: () => true },
  beanie: { name: 'Cosy beanie', hint: 'Yours from day one', earned: () => true },
  flower: { name: 'Little flower', hint: 'Become buddies', earned: (p) => p.bond >= 20 },
  'party-hat': {
    name: 'Party hat',
    hint: 'First commit together',
    earned: milestone('first_commit'),
  },
  halo: {
    name: 'Comeback halo',
    hint: 'Turn three failures green',
    earned: milestone('green_after_fails'),
  },
  'wizard-hat': {
    name: 'Wizard hat',
    hint: '100 passing test runs',
    earned: milestone('tests_100'),
  },
  crown: { name: 'Tiny crown', hint: 'Become best friends', earned: (p) => p.bond >= 80 },
};

export type WardrobeEntry = { id: ItemId; name: string; hint: string; unlocked: boolean };

export function wardrobe(progress: Progress): WardrobeEntry[] {
  return ITEM_IDS.map((id) => {
    const { name, hint, earned } = ITEMS[id];
    return { id, name, hint, unlocked: earned(progress) };
  });
}

/**
 * `auto` dresses for the moment: headphones during a focus timer, a beanie from December to
 * February. A chosen item that is not earned yet is simply not worn.
 */
export function chooseOutfit(
  choice: OutfitChoice,
  entries: readonly WardrobeEntry[],
  moment: { focusing: boolean; month: number },
): ItemId | null {
  if (choice === 'none') return null;
  if (choice !== 'auto') {
    return entries.some((entry) => entry.id === choice && entry.unlocked) ? choice : null;
  }
  if (moment.focusing) return 'headphones';
  return moment.month === 12 || moment.month <= 2 ? 'beanie' : null;
}
