// User settings, persisted in state.json.
import * as z from 'zod/mini';

/** The window corner the pet sits in. */
export const CORNERS = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const;
export const ANCHORS = ['free', ...CORNERS] as const;

export const settingsSchema = z.object({
  visible: z.boolean(),
  quiet: z.boolean(),
  focus: z.boolean(),
  petId: z.string(),
  /** Multiplies the pack's own scale. */
  scale: z.number().check(z.minimum(0.5), z.maximum(2)),
  opacity: z.number().check(z.minimum(0.2), z.maximum(1)),
  anchor: z.enum(ANCHORS),
  autoStart: z.boolean(),
  osNotifications: z.boolean(),
  launchAtLogin: z.boolean(),
  userName: z.string().check(z.maxLength(32)),
  windowPosition: z.nullable(z.object({ x: z.int(), y: z.int() })),
  /** Pet corner while `anchor` is "free", chosen after each drag. */
  windowCorner: z.enum(CORNERS),
});

export type Settings = z.infer<typeof settingsSchema>;
export type Anchor = (typeof ANCHORS)[number];
export type Corner = (typeof CORNERS)[number];

export const DEFAULT_SETTINGS: Settings = {
  visible: true,
  quiet: false,
  focus: false,
  petId: 'mochi',
  scale: 1,
  opacity: 1,
  anchor: 'bottom-right',
  autoStart: true,
  osNotifications: false,
  launchAtLogin: false,
  userName: '',
  windowPosition: null,
  windowCorner: 'bottom-right',
};
