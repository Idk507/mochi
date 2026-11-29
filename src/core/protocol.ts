// HTTP and on-disk shapes shared by the daemon, the hook and the CLI.
import * as z from 'zod/mini';
import type { SessionView, Emotion, Mood, BondView, Stats } from './types';

/** daemon.json, written by the daemon. */
export const daemonInfoSchema = z.object({
  port: z.int().check(z.minimum(1), z.maximum(65535)),
  token: z.string().check(z.regex(/^[a-f0-9]{64}$/)),
  pid: z.int(),
  version: z.string(),
});

/** launch.json, written by the app so the hook and CLI can start it again. */
export const launchInfoSchema = z.object({
  command: z.string().check(z.minLength(1)),
  args: z.array(z.string()),
  autoStart: z.boolean(),
});

export const COMMANDS = [
  'wake',
  'tuck',
  'toggle',
  'switch',
  'quiet',
  'focus',
  'set',
  'timer',
  'chat',
  'stop',
] as const;

/**
 * switch: arg = pet id. quiet / focus: arg = "on" | "off" | omitted (toggle).
 * set: arg = "key=value" for scale, opacity, anchor, autoStart, osNotifications,
 * launchAtLogin, userName, sounds, effects or outfit.
 * timer: arg = minutes, "off", or omitted for the default length.
 */
export const commandSchema = z.strictObject({
  cmd: z.enum(COMMANDS),
  arg: z.optional(z.string().check(z.maxLength(128))),
});

export type DaemonInfo = z.infer<typeof daemonInfoSchema>;
export type LaunchInfo = z.infer<typeof launchInfoSchema>;
export type Command = z.infer<typeof commandSchema>;
export type CommandName = Command['cmd'];

export type CommandResponse = { ok: boolean; message: string };

export type PetSummary = {
  id: string;
  name: string;
  description: string;
  builtIn: boolean;
  /** data: URL, or null when the pack has no preview. */
  preview: string | null;
};

export type StatusResponse = {
  version: string;
  visible: boolean;
  quiet: boolean;
  focus: boolean;
  petId: string;
  pets: Pick<PetSummary, 'id' | 'name' | 'builtIn'>[];
  emotion: Emotion;
  mood: Mood;
  bond: BondView;
  streakDays: number;
  stats: Stats;
  sessions: SessionView[];
};
