// Accessories, particles, cues and the new commands.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { ITEM_IDS } from '../../src/core/wardrobe';
import { planCommand } from '../../src/main/commands';
import { accessoryBlocks, findHead } from '../../src/renderer/logic/accessories';
import { flagCommand, outfitCommand, timerCommand } from '../../src/renderer/logic/commands';
import { cuesFor } from '../../src/renderer/logic/cues';
import { countdownText } from '../../src/renderer/logic/format';
import { burst, step } from '../../src/renderer/logic/particles';
import { PETS, readJson, session, view } from './helpers';

describe('accessories', () => {
  it.each(['mochi', 'bolt', 'sprout', 'pebble', 'nimbus', 'ember'])(
    'fit on the idle frame of %s',
    (id) => {
      const pack = readJson(join(PETS, id, 'pet.json')) as {
        frame: { width: number; height: number };
        animations: { idle: { row: number } };
      };
      const sheet = PNG.sync.read(readFileSync(join(PETS, id, 'spritesheet.png')));
      const cell = { x: 0, y: pack.animations.idle.row * pack.frame.height };
      const head = findHead(sheet.data, sheet.width, pack.frame, cell);
      expect(head).not.toBeNull();
      for (const item of ITEM_IDS) {
        const blocks = accessoryBlocks(item, head!);
        expect(blocks.length, item).toBeGreaterThan(0);
        // Most of every item must land inside the frame, or it would be cut off.
        const inside = blocks.filter((b) => b.x >= 0 && b.y >= 0 && b.x < pack.frame.width);
        expect(inside.length / blocks.length, `${id} ${item}`).toBeGreaterThan(0.85);
      }
    },
  );

  it('finds no head in an empty frame', () => {
    expect(findHead(new Uint8Array(16 * 4), 4, { width: 4, height: 4 }, { x: 0, y: 0 })).toBe(null);
  });
});

describe('particles', () => {
  it.each(['confetti', 'sparkles', 'hearts', 'rain'] as const)('%s always ends', (effect) => {
    let particles = burst(effect, () => 0.5, { width: 240, height: 230 });
    expect(particles.length).toBeGreaterThan(0);
    for (let i = 0; i < 100; i += 1) particles = step(particles, 0.05);
    expect(particles).toEqual([]);
  });
});

describe('cues', () => {
  const calm = view({ sounds: true });
  const at = (changes: Parameters<typeof view>[0]) => view({ sounds: true, ...changes });
  const waiting = at({ sessions: [session({ activity: 'waiting' })] });

  it('stays silent on the first view', () => {
    expect(cuesFor(null, waiting, 0, false)).toEqual({ effects: [], sounds: [] });
  });

  it('chirps when a session starts needing you, once', () => {
    expect(cuesFor(calm, waiting, 0, false).sounds).toEqual(['needs']);
    expect(cuesFor(waiting, waiting, 0, false).sounds).toEqual([]);
  });

  it('celebrates a commit and a finished timer', () => {
    expect(cuesFor(calm, at({ emotion: 'proud' }), 0, false)).toEqual({
      effects: ['confetti'],
      sounds: ['cheer'],
    });
    const running = at({ timer: { endsAt: 1000, minutes: 1 } });
    expect(cuesFor(running, calm, 1000, false).sounds).toEqual(['timer']);
    // Stopping early is not a celebration.
    const early = at({ timer: { endsAt: 60_000, minutes: 1 } });
    expect(cuesFor(early, calm, 1000, false)).toEqual({ effects: [], sounds: [] });
  });

  it('honours quiet, focus, reduced motion and the switches', () => {
    const proud = (changes: Parameters<typeof view>[0]) => at({ emotion: 'proud', ...changes });
    expect(cuesFor(calm, proud({ quiet: true }), 0, false).sounds).toEqual([]);
    expect(cuesFor(calm, proud({ focus: true }), 0, false)).toEqual({ effects: [], sounds: [] });
    expect(cuesFor(calm, proud({}), 0, true).effects).toEqual([]);
    expect(cuesFor(calm, proud({ effects: false, sounds: false }), 0, false)).toEqual({
      effects: [],
      sounds: [],
    });
    expect(cuesFor(calm, { ...waiting, focus: true }, 0, false).sounds).toEqual(['needs']);
  });
});

describe('new panel commands', () => {
  it('are accepted by the main process', () => {
    const commands = [
      flagCommand('sounds', true),
      flagCommand('effects', false),
      outfitCommand('beanie'),
      outfitCommand('auto'),
      timerCommand(false),
      timerCommand(true),
    ];
    for (const command of commands) {
      expect(planCommand(command, DEFAULT_SETTINGS, () => true)).toMatchObject({ ok: true });
    }
  });

  it('rejects nonsense timers and outfits', () => {
    for (const arg of ['0', '999', 'soon', '1.5']) {
      expect(planCommand({ cmd: 'timer', arg }, DEFAULT_SETTINGS, () => true).ok).toBe(false);
    }
    const bad = planCommand({ cmd: 'set', arg: 'outfit=cape' }, DEFAULT_SETTINGS, () => true);
    expect(bad.ok).toBe(false);
  });

  it('formats the countdown', () => {
    expect(countdownText(25 * 60_000, 0)).toBe('25:00');
    expect(countdownText(5_100, 0)).toBe('0:06');
    expect(countdownText(0, 9_000)).toBe('0:00');
  });
});
