// Holds the brain and the settings and tells the host what changed. No Electron.
import { APP_VERSION, UI } from '../core/config';
import type { PetEvent } from '../core/events';
import type { LinePools } from '../core/lines';
import { STATE_SCHEMA_VERSION, type StateFile } from '../core/persisted';
import type { Command, CommandResponse, PetSummary, StatusResponse } from '../core/protocol';
import { DEFAULT_SETTINGS, settingsSchema, type Settings } from '../core/settings';
import type { BrainContext, BrainEffect, Interaction, PetViewState } from '../core/types';
import { activatePet, type ActivePet } from './active-pet';
import type { BrainApi, BrainResult, BrainState } from './brain-api';
import { planCommand } from './commands';
import { MAIN } from './constants';
import type { Logger } from './logger';
import type { PetPacks } from './pets/pack-loader';

export type ControllerHost = {
  view(view: PetViewState): void;
  pet(pet: ActivePet): void;
  settings(next: Settings, previous: Settings): void;
  notify(effect: BrainEffect): void;
  openChat?(): void;
  quit(): void;
};

export type ControllerDeps = {
  brain: BrainApi;
  packs: PetPacks;
  baseLines: LinePools;
  logger: Logger;
  host: ControllerHost;
  save(snapshot: () => StateFile): void;
  now?: () => number;
  rng?: () => number;
};

export type Controller = ReturnType<typeof createController>;

/** Ignores sub-visible mood drift so the renderer only hears about real changes. */
const fingerprint = (view: PetViewState): string =>
  JSON.stringify(view, (_key, value: unknown) =>
    typeof value === 'number' ? Math.round(value * 100) / 100 : value,
  );

export function createController(deps: ControllerDeps, initial: StateFile | null) {
  const { brain: api, packs, baseLines, logger, host } = deps;
  const now = deps.now ?? Date.now;
  const rng = deps.rng ?? Math.random;
  let settings: Settings = initial?.settings ?? { ...DEFAULT_SETTINGS };
  let pet = activatePet(packs, settings.petId, baseLines);

  const context = (): BrainContext => {
    const time = now();
    return {
      now: time,
      rng,
      utcOffsetMinutes: -new Date(time).getTimezoneOffset(),
      personality: pet.personality,
      lines: pet.lines,
      settings: { ...settings, petId: pet.id },
    };
  };

  let brain: BrainState = api.createBrain(initial?.brain ?? null, context());
  let sent = '';
  let savedAt = now();
  let timer: NodeJS.Timeout | null = null;

  const snapshot = (): StateFile => ({
    schemaVersion: STATE_SCHEMA_VERSION,
    settings,
    brain: api.toPersisted(brain),
  });
  const save = (): void => {
    savedAt = now();
    deps.save(snapshot);
  };
  const view = (): PetViewState => api.deriveView(brain, context());
  const push = (force = false): void => {
    const next = view();
    const key = fingerprint(next);
    if (!force && key === sent) return;
    sent = key;
    host.view(next);
  };

  /** A failing step is logged; the daemon keeps running. */
  const guard = (what: string, work: () => void): void => {
    try {
      work();
    } catch (error) {
      logger.error(`${what} failed`, error);
    }
  };
  const absorb = (result: BrainResult): void => {
    brain = result.brain;
    for (const effect of result.effects) {
      // Focus mode still wants to know when Claude needs you; quiet mode wants nothing.
      if (settings.osNotifications && !settings.quiet) host.notify(effect);
    }
    push();
  };

  const updateSettings = (patch: Partial<Settings>): void => {
    const previous = settings;
    const next = settingsSchema.parse({ ...previous, ...patch });
    if (JSON.stringify(next) === JSON.stringify(previous)) return;
    settings = next;
    // Scheduled first, so a failing host cannot lose the change.
    save();
    if (next.petId !== previous.petId) {
      pet = activatePet(packs, next.petId, baseLines);
      host.pet(pet);
    }
    host.settings(next, previous);
    push();
  };

  const tick = (): void =>
    guard('tick', () => {
      absorb(api.tick(brain, context()));
      if (now() - savedAt >= MAIN.autosaveMs) save();
    });

  return {
    start(): void {
      timer ??= setInterval(tick, UI.tickMs);
    },
    stop(): void {
      if (timer) clearInterval(timer);
      timer = null;
    },
    tick,
    snapshot,
    view,
    updateSettings,
    getSettings: (): Settings => settings,
    getPet: (): ActivePet => pet,
    listPets: (): PetSummary[] => packs.list(),
    /** Sends the pet and the view again, for a renderer that just (re)loaded. */
    refresh(): void {
      host.pet(pet);
      guard('refresh', () => push(true));
    },
    handleEvent(event: PetEvent): void {
      const { kind, tool, project } = event;
      logger.info('event', { kind, tool, project });
      guard('event', () => {
        absorb(api.applyEvent(brain, event, context()));
        save();
      });
    },
    handleInteraction(interaction: Interaction): void {
      guard('interaction', () => {
        absorb(api.applyInteraction(brain, interaction, context()));
        save();
      });
    },
    dismissBubble(id: string): void {
      guard('dismiss', () => {
        brain = api.dismissBubble(brain, id);
        push();
        save();
      });
    },
    handleCommand(command: Command): CommandResponse {
      logger.info('command', { cmd: command.cmd });
      try {
        const plan = planCommand(command, settings, (id) => packs.load(id) !== null);
        // Re-selecting the current id reloads a pack that was edited on disk.
        if (plan.ok && command.cmd === 'switch' && command.arg === settings.petId) {
          pet = activatePet(packs, settings.petId, baseLines);
          host.pet(pet);
          push(true);
        }
        if (plan.patch) updateSettings(plan.patch);
        if (plan.timer !== undefined) {
          brain =
            plan.timer > 0 ? api.startTimer(brain, plan.timer, context()) : api.stopTimer(brain);
          push();
        }
        if (plan.openChat) host.openChat?.();
        if (plan.quit) host.quit();
        return { ok: plan.ok, message: plan.message };
      } catch (error) {
        logger.error('command failed', error);
        return { ok: false, message: 'Something went wrong. See the Mochi log.' };
      }
    },
    status(): StatusResponse {
      const state = view();
      return {
        version: APP_VERSION,
        visible: settings.visible,
        quiet: settings.quiet,
        focus: settings.focus,
        petId: pet.id,
        pets: packs.list().map(({ id, name, builtIn }) => ({ id, name, builtIn })),
        emotion: state.emotion,
        mood: state.mood,
        bond: state.bond,
        streakDays: state.streakDays,
        stats: state.stats,
        sessions: state.sessions,
      };
    },
  };
}
