import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as brain from '../../src/core/brain';
import { UI } from '../../src/core/config';
import type { PetEvent } from '../../src/core/events';
import en from '../../src/core/lines/en.json';
import { linePoolsSchema } from '../../src/core/lines';
import { stateFileSchema, type StateFile } from '../../src/core/persisted';
import type { Command } from '../../src/core/protocol';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import type { BrainApi } from '../../src/main/brain-api';
import { MAIN } from '../../src/main/constants';
import { createController } from '../../src/main/controller';
import { createPetPacks } from '../../src/main/pets/pack-loader';
import { recordingLogger, tempDir, writePack } from './helpers';

const START = Date.UTC(2026, 5, 10, 12);

function setup(initial: StateFile | null = null, api: BrainApi = brain) {
  const root = tempDir();
  const builtInDir = join(root, 'pets');
  const userDir = join(root, 'user');
  mkdirSync(userDir);
  writePack(builtInDir, 'mochi');
  writePack(builtInDir, 'bolt');
  const logger = recordingLogger();
  const host = { view: vi.fn(), pet: vi.fn(), settings: vi.fn(), notify: vi.fn(), quit: vi.fn() };
  const save = vi.fn<(snapshot: () => StateFile) => void>();
  const clock = { now: START };
  const controller = createController(
    {
      brain: api,
      packs: createPetPacks({ builtInDir, userDir, logger }),
      baseLines: linePoolsSchema.parse(en),
      logger,
      host,
      save,
      now: () => clock.now,
      rng: () => 0.5,
    },
    initial,
  );
  const run = (cmd: Command['cmd'], arg?: string) => controller.handleCommand({ cmd, arg });
  return { controller, host, save, clock, logger, userDir, run };
}

const event = (kind: PetEvent['kind'], extra: Partial<PetEvent> = {}): PetEvent => ({
  v: 1,
  ts: START,
  sessionId: 's1',
  project: 'demo',
  kind,
  ...extra,
});

const withSettings = (settings: Partial<StateFile['settings']>): StateFile => ({
  schemaVersion: 1,
  settings: { ...DEFAULT_SETTINGS, ...settings },
  brain: null,
});

afterEach(() => vi.useRealTimers());

describe('commands', () => {
  it('wakes, tucks and toggles', () => {
    const { controller, run, host } = setup();
    expect(run('tuck')).toMatchObject({ ok: true });
    expect(controller.getSettings().visible).toBe(false);
    run('toggle');
    expect(controller.getSettings().visible).toBe(true);
    run('toggle');
    run('wake');
    expect(controller.getSettings().visible).toBe(true);
    expect(host.settings).toHaveBeenCalledTimes(4);
  });

  it.each(['quiet', 'focus'] as const)('sets and toggles %s mode', (mode) => {
    const { controller, run } = setup();
    run(mode);
    expect(controller.getSettings()[mode]).toBe(true);
    run(mode, 'on');
    expect(controller.getSettings()[mode]).toBe(true);
    run(mode, 'off');
    expect(controller.getSettings()[mode]).toBe(false);
    expect(run(mode, 'maybe').ok).toBe(false);
    expect(controller.view()[mode]).toBe(false);
  });

  it('switches only to usable pets', () => {
    const { controller, run, host } = setup();
    expect(run('switch', 'bolt')).toMatchObject({ ok: true });
    expect(controller.getPet().id).toBe('bolt');
    expect(controller.view().petId).toBe('bolt');
    expect(host.pet).toHaveBeenCalledTimes(1);
    for (const arg of [undefined, 'ghost', '../mochi']) expect(run('switch', arg).ok).toBe(false);
    expect(controller.getSettings().petId).toBe('bolt');
  });

  it('reloads the current pet when it is selected again', () => {
    const { controller, run, host, userDir } = setup();
    writePack(userDir, 'mochi', { name: 'Edited' });
    run('switch', 'mochi');
    expect(controller.getPet().assets?.manifest.name).toBe('Edited');
    expect(host.pet).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['scale=1.5', 'scale', 1.5],
    ['opacity=0.4', 'opacity', 0.4],
    ['anchor=top-left', 'anchor', 'top-left'],
    ['autoStart=off', 'autoStart', false],
    ['osNotifications=on', 'osNotifications', true],
    ['launchAtLogin=true', 'launchAtLogin', true],
    ['userName= Ada = L ', 'userName', 'Ada = L'],
    ['userName=', 'userName', ''],
  ] as const)('applies set %s', (arg, key, value) => {
    const { controller, run } = setup();
    expect(run('set', arg).ok).toBe(true);
    expect(controller.getSettings()[key]).toBe(value);
  });

  it.each([
    undefined,
    '',
    'scale',
    'scale=',
    'scale=9',
    'scale=big',
    'opacity=0',
    'anchor=middle',
    'autoStart=maybe',
    `userName=${'x'.repeat(33)}`,
    'visible=false',
    'petId=bolt',
    'windowPosition=1',
    '__proto__=1',
    '=1',
  ])('refuses set %j', (arg) => {
    const { controller, run } = setup();
    expect(run('set', arg).ok).toBe(false);
    expect(controller.getSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('forgets the dragged position when a corner is chosen', () => {
    const { controller, run } = setup(
      withSettings({ anchor: 'free', windowPosition: { x: 5, y: 6 } }),
    );
    run('set', 'anchor=free');
    expect(controller.getSettings().windowPosition).toEqual({ x: 5, y: 6 });
    run('set', 'anchor=bottom-left');
    expect(controller.getSettings().windowPosition).toBeNull();
  });

  it('asks the host to quit on stop', () => {
    const { run, host } = setup();
    expect(run('stop').ok).toBe(true);
    expect(host.quit).toHaveBeenCalled();
  });

  it('reports a host failure instead of throwing', () => {
    const { run, host, logger } = setup();
    host.settings.mockImplementation(() => {
      throw new Error('window gone');
    });
    expect(run('tuck').ok).toBe(false);
    expect(logger.entries.join()).toContain('window gone');
  });
});

describe('events and views', () => {
  it('logs only kind, tool and project', () => {
    const { controller, logger } = setup();
    controller.handleEvent(event('tool_start', { tool: 'Bash', sessionId: 'secret-session' }));
    const entry = logger.entries.find((line) => line.startsWith('info event'));
    expect(entry).toBe('info event {"kind":"tool_start","tool":"Bash","project":"demo"}');
  });

  it('pushes a view only when it changes', () => {
    const { controller, host } = setup();
    controller.handleEvent(event('prompt'));
    expect(host.view).toHaveBeenCalledTimes(1);
    controller.dismissBubble('no-such-bubble');
    controller.dismissBubble('no-such-bubble');
    expect(host.view).toHaveBeenCalledTimes(1);
    controller.refresh();
    expect(host.view).toHaveBeenCalledTimes(2);
    expect(host.pet).toHaveBeenCalledTimes(1);
  });

  it('describes the status', () => {
    const { controller } = setup();
    controller.handleEvent(event('prompt'));
    const status = controller.status();
    expect(status).toMatchObject({ visible: true, petId: 'mochi', quiet: false });
    expect(status.pets).toEqual([
      { id: 'mochi', name: 'MOCHI', builtIn: true },
      { id: 'bolt', name: 'BOLT', builtIn: true },
    ]);
    expect(status.sessions).toHaveLength(1);
  });

  it.each([
    [{ osNotifications: true }, 1],
    [{ osNotifications: true, focus: true }, 1],
    [{ osNotifications: true, quiet: true }, 0],
    [{ osNotifications: false }, 0],
  ])('notifies according to %j', (settings, times) => {
    const { controller, host } = setup(withSettings(settings));
    controller.handleEvent(event('prompt'));
    controller.handleEvent(event('needs_input'));
    expect(host.notify).toHaveBeenCalledTimes(times);
  });

  it('shows the default pet for a missing one without losing the choice', () => {
    const { controller } = setup(withSettings({ petId: 'gone' }));
    expect(controller.view().petId).toBe('mochi');
    expect(controller.status().petId).toBe('mochi');
    expect(controller.snapshot().settings.petId).toBe('gone');
  });

  it('produces state that can be saved and restored', () => {
    const { controller, save } = setup();
    controller.handleEvent(event('session_start'));
    controller.handleInteraction('pet');
    const snapshot = save.mock.lastCall![0]();
    expect(stateFileSchema.safeParse(snapshot).success).toBe(true);
    expect(setup(snapshot).controller.view().bond.value).toBe(snapshot.brain?.bond);
  });
});

describe('ticking', () => {
  it('ticks on a timer and autosaves now and then', () => {
    vi.useFakeTimers();
    const tick = vi.fn(brain.tick);
    const { controller, save, clock } = setup(null, { ...brain, tick });
    controller.start();
    controller.start();
    vi.advanceTimersByTime(UI.tickMs * 3);
    expect(tick).toHaveBeenCalledTimes(3);
    expect(save).not.toHaveBeenCalled();
    clock.now += MAIN.autosaveMs;
    vi.advanceTimersByTime(UI.tickMs);
    expect(save).toHaveBeenCalledTimes(1);
    controller.stop();
    vi.advanceTimersByTime(UI.tickMs * 3);
    expect(tick).toHaveBeenCalledTimes(4);
  });

  it('keeps running when the brain throws', () => {
    const failing = (): never => {
      throw new Error('brain bug');
    };
    const { controller, logger } = setup(null, {
      ...brain,
      tick: failing,
      applyEvent: failing,
    });
    expect(() => controller.tick()).not.toThrow();
    expect(() => controller.handleEvent(event('prompt'))).not.toThrow();
    expect(logger.entries.join()).toContain('brain bug');
  });

  it('works with the built-in pets', () => {
    const logger = recordingLogger();
    const packs = createPetPacks({
      builtInDir: resolve(__dirname, '..', '..', 'pets'),
      userDir: join(tempDir(), 'none'),
      logger,
    });
    const ids = packs.list().map((pet) => pet.id);
    expect(ids[0]).toBe('mochi');
    expect(ids).toEqual(expect.arrayContaining(['bolt', 'sprout']));
    expect(logger.entries).toEqual([]);
  });
});
