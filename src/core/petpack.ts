// pet.json schema and animation fallback. Packs are data only.
import * as z from 'zod/mini';
import type { Emotion } from './types';

export const ANIMATIONS = [
  'idle',
  'blink',
  'think',
  'work',
  'wave',
  'happy',
  'celebrate',
  'worried',
  'sad',
  'sleep',
  'startled',
  'loved',
  'dragged',
  'dance',
] as const;

export const REQUIRED_ANIMATIONS = [
  'idle',
  'think',
  'work',
  'wave',
  'happy',
  'worried',
  'sleep',
] as const;

export type AnimationName = (typeof ANIMATIONS)[number];

export const DEFAULT_EMOTION_MAP: Record<Emotion, AnimationName> = {
  content: 'idle',
  focused: 'work',
  curious: 'think',
  excited: 'happy',
  happy: 'happy',
  proud: 'celebrate',
  relieved: 'happy',
  worried: 'worried',
  sad: 'sad',
  alert: 'wave',
  sleepy: 'sleep',
  startled: 'startled',
  loved: 'loved',
};

const int = (min: number, max: number) => z.int().check(z.minimum(min), z.maximum(max));
const unit = () => z.number().check(z.minimum(0), z.maximum(1));
const fileName = () =>
  z.string().check(z.regex(/^[A-Za-z0-9._-]+\.(png|webp)$/, 'plain .png or .webp file name'));

export const animationSchema = z.object({
  row: int(0, 63),
  frames: int(1, 64),
  fps: int(1, 60),
  loop: z.boolean(),
  next: z.optional(z.string()),
});

export const personalitySchema = z.object({
  cheer: unit(),
  energy: unit(),
  chattiness: unit(),
  curiosity: unit(),
});

export const PET_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/;

export const petManifestSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().check(z.regex(PET_ID_PATTERN)),
  name: z.string().check(z.minLength(1), z.maxLength(40)),
  author: z.string(),
  version: z.string(),
  description: z.string().check(z.maxLength(200)),
  spritesheet: fileName(),
  frame: z.object({ width: int(8, 512), height: int(8, 512) }),
  scale: z.number().check(z.minimum(0.25), z.maximum(8)),
  pixelArt: z.boolean(),
  personality: personalitySchema,
  animations: z.record(z.string(), animationSchema),
  emotionMap: z.optional(z.record(z.string(), z.string())),
});

export type Animation = z.infer<typeof animationSchema>;
export type Personality = z.infer<typeof personalitySchema>;
export type PetManifest = z.infer<typeof petManifestSchema>;

export const DEFAULT_PERSONALITY: Personality = {
  cheer: 0.8,
  energy: 0.5,
  chattiness: 0.5,
  curiosity: 0.7,
};

const FALLBACK: Partial<Record<AnimationName, AnimationName>> = {
  celebrate: 'happy',
  loved: 'happy',
  dance: 'happy',
  sad: 'worried',
  startled: 'idle',
  dragged: 'idle',
  blink: 'idle',
};

/** Returns an animation the pack actually has, ending at `idle`. */
export function resolveAnimation(pack: PetManifest, name: string): string {
  let current: string | undefined = name;
  while (current !== undefined) {
    if (pack.animations[current]) return current;
    current = FALLBACK[current as AnimationName];
  }
  return 'idle';
}

export function animationForEmotion(pack: PetManifest, emotion: Emotion): string {
  return resolveAnimation(pack, pack.emotionMap?.[emotion] ?? DEFAULT_EMOTION_MAP[emotion]);
}

/** Problems that make a pack unusable, given the sheet's pixel size. Empty means valid. */
export function checkSheet(pack: PetManifest, width: number, height: number): string[] {
  const problems: string[] = [];
  for (const name of REQUIRED_ANIMATIONS) {
    if (!pack.animations[name]) problems.push(`missing required animation "${name}"`);
  }
  if (width > 2048 || height > 2048) problems.push('spritesheet larger than 2048x2048');
  for (const [name, anim] of Object.entries(pack.animations)) {
    if ((anim.row + 1) * pack.frame.height > height) problems.push(`"${name}" row is off sheet`);
    if (anim.frames * pack.frame.width > width) problems.push(`"${name}" frames are off sheet`);
  }
  return problems;
}
