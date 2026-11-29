import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { petManifestSchema, type PetManifest } from '../../src/core/petpack';
import type { PetViewState, SessionView } from '../../src/core/types';

export const ROOT = resolve(__dirname, '../..');
export const PETS = join(ROOT, 'pets');

export const readJson = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));

export const mochiPack = (): PetManifest =>
  petManifestSchema.parse(readJson(join(PETS, 'mochi', 'pet.json')));

export function view(changes: Partial<PetViewState> = {}): PetViewState {
  return {
    emotion: 'content',
    activity: 'idle',
    waitingCalm: false,
    headline: null,
    sessions: [],
    bubble: null,
    todo: null,
    bond: { value: 0, level: 'new', levelName: 'New friend' },
    streakDays: 0,
    stats: { testsPassed: 0, testsFailed: 0, commits: 0, sessions: 0 },
    mood: { valence: 0, energy: 0.5 },
    danceUnlocked: false,
    petId: 'mochi',
    tucked: false,
    scale: 1,
    opacity: 1,
    quiet: false,
    focus: false,
    osNotifications: false,
    sounds: false,
    effects: true,
    outfit: null,
    outfitChoice: 'auto',
    wardrobe: [],
    timer: null,
    ...changes,
  };
}

export function session(changes: Partial<SessionView> = {}): SessionView {
  return {
    sessionId: 's1',
    project: 'my-app',
    activity: 'working',
    tool: 'Bash',
    detail: null,
    since: 0,
    lastEventAt: 0,
    todo: null,
    ...changes,
  };
}
