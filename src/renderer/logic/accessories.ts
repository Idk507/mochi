// Original pixel-art accessories, placed on whatever head a pet pack happens to draw.
import type { ItemId } from '../../core/wardrobe';
import type { Size } from './regions';

/** Where the head is in one frame, in frame pixels. */
export type Head = { left: number; right: number; top: number };
export type Block = { x: number; y: number; width: number; height: number; color: string };

/**
 * Finds the head: the first row that is a decent share of the pet's widest row, so thin
 * antennae, leaves and sparkles above it are skipped.
 */
export function findHead(
  rgba: ArrayLike<number>,
  sheetWidth: number,
  frame: Size,
  cell: { x: number; y: number },
): Head | null {
  const rows: ({ left: number; right: number } | null)[] = [];
  for (let y = 0; y < frame.height; y += 1) {
    let left = -1;
    let right = -1;
    for (let x = 0; x < frame.width; x += 1) {
      if ((rgba[((cell.y + y) * sheetWidth + cell.x + x) * 4 + 3] ?? 0) < 200) continue;
      if (left < 0) left = x;
      right = x + 1;
    }
    rows.push(left < 0 ? null : { left, right });
  }
  const widest = Math.max(0, ...rows.map((row) => (row ? row.right - row.left : 0)));
  const top = rows.findIndex((row) => row !== null && row.right - row.left >= widest * 0.45);
  if (widest === 0 || top < 0) return null;
  // A rounded head keeps widening below its crown; measure a little further down.
  const near = rows.slice(top, top + Math.round(frame.height * 0.15) + 1);
  const left = Math.min(...near.flatMap((row) => (row ? [row.left] : [])));
  const right = Math.max(...near.flatMap((row) => (row ? [row.right] : [])));
  return { left, right, top };
}

type Sprite = { rows: string[]; colors: Record<string, string>; sink: number; shift: number };

const OUTLINE = '#4a3350';

/** `sink` rows overlap the head; `shift` moves sideways. "." is transparent. */
const SPRITES: Record<Exclude<ItemId, 'headphones' | 'beanie'>, Sprite> = {
  'party-hat': {
    sink: 4,
    shift: 0,
    colors: { o: OUTLINE, a: '#ff6fa5', b: '#ffe066', p: '#7ad7f0', w: '#ffffff' },
    rows: [
      '.......pp.......',
      '......pwpp......',
      '.......oo.......',
      '......oaao......',
      '......oaao......',
      '.....obbbbo.....',
      '.....obbbbo.....',
      '....oaaaaaao....',
      '....oawaaaao....',
      '...obbbbbbbbo...',
      '...obbbbbbbbo...',
      '..oaaaaaaaawao..',
      '..oaaaaaaaaaao..',
      '.oppppppppppppo.',
      '.oooooooooooooo.',
    ],
  },
  flower: {
    sink: 4,
    shift: 9,
    colors: { o: OUTLINE, a: '#ff9ec4', y: '#ffd23f' },
    rows: [
      '..oo.oo..',
      '.oaaoaao.',
      '.oaaaaao.',
      '..oayao..',
      '.oayyyao.',
      '.oaayaao.',
      '..oo.oo..',
    ],
  },
  halo: {
    sink: -3,
    shift: 0,
    colors: { o: '#c98a00', a: '#ffe680' },
    rows: [
      '...oooooooooo...',
      '.ooaaaaaaaaaaoo.',
      'oaao........oaao',
      '.ooaaaaaaaaaaoo.',
      '...oooooooooo...',
    ],
  },
  'wizard-hat': {
    sink: 3,
    shift: 0,
    colors: { o: OUTLINE, a: '#5b4bb7', b: '#7d6ce0', y: '#ffd23f' },
    rows: [
      '...........oo.......',
      '..........obo.......',
      '.........obbo.......',
      '........obbao.......',
      '.......obyaao.......',
      '.......obaaaao......',
      '......obaaayao......',
      '......obaaaaaao.....',
      '.....obayaaaaao.....',
      '....oyyyyyyyyyyo....',
      '.oooaaaaaaaaaaaaooo.',
      'oaaaaaaaaaaaaaaaaaao',
      '.oooooooooooooooooo.',
    ],
  },
  crown: {
    sink: 2,
    shift: 0,
    colors: { o: '#8a5a00', a: '#ffcc33', b: '#ffe58a', r: '#ff5d7a' },
    rows: [
      '.o....o....o.',
      'obo..obo..obo',
      'obbooabaoobbo',
      'obaaaaaaaaabo',
      'oaaraaraaraao',
      'oaaaaaaaaaaao',
      'ooooooooooooo',
    ],
  },
};

/** A band over the head with a cup on each side, sized to the head it sits on. */
function headphones(head: Head): Block[] {
  const left = head.left - 2;
  const right = head.right - 1;
  const top = head.top - 3;
  const cupY = head.top + 8;
  const band = (x: number, y: number, width: number, height: number): Block => ({
    x,
    y,
    width,
    height,
    color: OUTLINE,
  });
  return [
    band(left + 5, top, right - left - 7, 2),
    band(left + 3, top + 1, 3, 2),
    band(right - 3, top + 1, 3, 2),
    band(left + 1, top + 3, 3, cupY - top - 3),
    band(right - 1, top + 3, 3, cupY - top - 3),
    ...[left - 1, right - 2].flatMap((x) => [
      band(x, cupY, 6, 10),
      { x: x + 1, y: cupY + 1, width: 4, height: 8, color: '#ff7a59' },
      { x: x + 2, y: cupY + 2, width: 1, height: 4, color: '#ffc2ad' },
    ]),
  ];
}

/** A knitted cap sized to the head: pom-pom, rounded dome and a ribbed brim. */
function beanie(head: Head): Block[] {
  const width = Math.max(16, Math.min(30, Math.round((head.right - head.left) * 0.72)));
  const x = Math.round((head.left + head.right - width) / 2);
  const brim = head.top + 3;
  const box = (dx: number, y: number, w: number, h: number, color: string): Block => ({
    x: x + dx,
    y,
    width: w,
    height: h,
    color,
  });
  // Each step of the dome is narrower than the one below it.
  const dome = [6, 3, 2, 1, 1, 0, 0].flatMap((inset, row) => {
    const y = brim - 7 + row;
    return [
      box(inset, y, width - inset * 2, 1, OUTLINE),
      box(inset + 1, y + (row === 0 ? 1 : 0), width - inset * 2 - 2, row === 0 ? 0 : 1, '#4f9d8f'),
    ];
  });
  const ribs = Array.from({ length: Math.floor((width - 2) / 3) }, (_, i) =>
    box(2 + i * 3, brim + 1, 1, 2, '#4f9d8f'),
  );
  const middle = Math.floor(width / 2);
  return [
    ...dome,
    box(-1, brim, width + 2, 4, OUTLINE),
    box(0, brim + 1, width, 2, '#6fc2b2'),
    ...ribs,
    box(middle - 3, brim - 12, 6, 5, OUTLINE),
    box(middle - 2, brim - 11, 4, 3, '#fff4e0'),
  ].filter((block) => block.height > 0);
}

/** The pixels to paint for an item on a head, in frame coordinates. */
export function accessoryBlocks(item: ItemId, head: Head): Block[] {
  if (item === 'headphones') return headphones(head);
  if (item === 'beanie') return beanie(head);
  const { rows, colors, sink, shift } = SPRITES[item];
  const width = Math.max(...rows.map((row) => row.length));
  const startX = Math.round((head.left + head.right - width) / 2) + shift;
  const startY = head.top - rows.length + sink;
  return rows.flatMap((row, dy) =>
    [...row].flatMap((key, dx) => {
      const color = colors[key];
      return color ? [{ x: startX + dx, y: startY + dy, width: 1, height: 1, color }] : [];
    }),
  );
}
