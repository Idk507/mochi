// Types shared by the brain, the daemon, the renderer and the CLI.
import type { BondLevelId, LinePools } from './lines';
import type { Personality } from './petpack';
import type { Settings } from './settings';
import type { ItemId, WardrobeEntry } from './wardrobe';

export const EMOTIONS = [
  'content',
  'focused',
  'curious',
  'excited',
  'happy',
  'proud',
  'relieved',
  'worried',
  'sad',
  'alert',
  'sleepy',
  'startled',
  'loved',
] as const;

export type Emotion = (typeof EMOTIONS)[number];

/** Order is display priority, highest first. */
export const ACTIVITY_STATES = ['waiting', 'error', 'working', 'thinking', 'done', 'idle'] as const;
export type ActivityState = (typeof ACTIVITY_STATES)[number];

export type Mood = {
  /** -1 (sad) .. +1 (happy) */
  valence: number;
  /** 0 (sleepy) .. 1 (excited) */
  energy: number;
};

export type Interaction = 'hover' | 'click' | 'pet' | 'drag_start' | 'drag_end';

export type Todo = { done: number; total: number };

export type SessionView = {
  sessionId: string;
  project: string;
  activity: ActivityState;
  tool: string | null;
  /** While working: what it is doing, such as "Running tests". */
  detail: string | null;
  /** When the current activity began. */
  since: number;
  lastEventAt: number;
  todo: Todo | null;
};

export type BubbleKind = 'speech' | 'alert' | 'done' | 'milestone' | 'recap';

export type Bubble = {
  id: string;
  text: string;
  kind: BubbleKind;
  expiresAt: number;
};

export type BondView = {
  value: number;
  level: BondLevelId;
  levelName: string;
};

export type Stats = {
  testsPassed: number;
  testsFailed: number;
  commits: number;
  sessions: number;
};

/** Everything the renderer needs to draw. No business logic on the other side. */
export type PetViewState = {
  emotion: Emotion;
  /** Aggregate across sessions. */
  activity: ActivityState;
  /** True once a wait has gone on long enough to switch from waving to a calm pose. */
  waitingCalm: boolean;
  /** Short status line, e.g. "Working · Bash — my-app". Null when idle. */
  headline: string | null;
  /** Sorted by activity priority, then most recent. */
  sessions: SessionView[];
  bubble: Bubble | null;
  todo: Todo | null;
  bond: BondView;
  streakDays: number;
  stats: Stats;
  mood: Mood;
  /** Bond-level unlock: the renderer may use the `dance` animation. */
  danceUnlocked: boolean;
  petId: string;
  /** Minimised to a small button. */
  tucked: boolean;
  scale: number;
  opacity: number;
  quiet: boolean;
  focus: boolean;
  osNotifications: boolean;
  sounds: boolean;
  effects: boolean;
  /** The accessory being worn right now. */
  outfit: ItemId | null;
  /** The saved choice: "auto", "none" or an item. */
  outfitChoice: Settings['outfit'];
  wardrobe: WardrobeEntry[];
  /** The running focus timer. */
  timer: FocusTimer | null;
};

export type FocusTimer = { endsAt: number; minutes: number };

/** Everything impure the brain needs is passed in. */
export type BrainContext = {
  now: number;
  /** Returns [0, 1). */
  rng: () => number;
  /** Minutes to add to UTC to get local time (e.g. India = 330). */
  utcOffsetMinutes: number;
  personality: Personality;
  lines: LinePools;
  settings: Settings;
};

/** Side effects the host should perform. */
export type BrainEffect = {
  type: 'notify';
  reason: 'needs_input' | 'done' | 'timer';
  title: string;
  body: string;
  sessionId: string;
};
