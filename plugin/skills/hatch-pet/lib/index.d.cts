// Types for the dependency-free drawing library (used by scripts/ and the tests).
export type Shape = (x: number, y: number) => boolean;

export type Style = {
  fill: string;
  outline?: string;
  shade?: string;
  light?: string;
  depth?: number;
};

export type Canvas = {
  width: number;
  height: number;
  data: Uint8Array;
  set(x: number, y: number, color: string): void;
  get(x: number, y: number): number[];
  rect(x: number, y: number, w: number, h: number, color: string): void;
  line(x1: number, y1: number, x2: number, y2: number, color: string): void;
  stamp(rows: string[], x: number, y: number, colors: Record<string, string>): void;
  blit(source: Canvas, dx: number, dy: number, scale?: number): void;
};

export type Offset = [number, number] | null;

export type Pose = {
  anim: string;
  frame: number;
  frames: number;
  x: number;
  y: number;
  lean: number;
  squash: [number, number];
  eyes: string;
  mouth: string;
  brows: string | null;
  blush: number;
  accent: number;
  typing: number;
  hands: { l: Offset; r: Offset };
  fx: [string, number, number][];
};

export type Look = {
  x?: number;
  y: number;
  gap?: number;
  mouthDy?: number;
  ink?: string;
  shine?: string;
  mouthFill?: string;
  blush?: string;
  blushDx?: number;
};

export type Stage = {
  canvas: Canvas;
  pose: Pose;
  at(x: number, y: number): [number, number];
  place(shape: Shape): Shape;
  paint(shape: Shape, style: Style): void;
  face(look: Look, changes?: Partial<Pose>): void;
  detail(rows: string[], x: number, y: number, colors: Record<string, string>): void;
};

export type Personality = {
  cheer: number;
  energy: number;
  chattiness: number;
  curiosity: number;
};

export type PetMeta = {
  id: string;
  name: string;
  author?: string;
  version?: string;
  description: string;
  scale?: number;
  personality: Personality;
};

export type PetDef = {
  meta: PetMeta;
  draw(stage: Stage): void;
  hand?(stage: Stage, side: number, x: number, y: number, active: boolean): void;
  adjust?(pose: Pose): Pose;
  handAt?: [number, number];
  /** Minimum distance from the centre for raised hands. */
  reach?: number;
  /** Eye height, so tears start in the right place. Default 45. */
  faceY?: number;
  shadow?: number;
};

export type AnimationEntry = {
  name: string;
  row: number;
  fps: number;
  loop: boolean;
  poses: Pose[];
};

export function createCanvas(width: number, height: number): Canvas;
export function parseColor(hex: string): [number, number, number, number];
export function ellipse(cx: number, cy: number, rx: number, ry: number): Shape;
export function superellipse(cx: number, cy: number, rx: number, ry: number, n: number): Shape;
export function box(left: number, top: number, w: number, h: number, r?: number): Shape;
export function capsule(x1: number, y1: number, x2: number, y2: number, r: number): Shape;
export function polygon(points: [number, number][]): Shape;
export function union(...shapes: Shape[]): Shape;
export function intersect(...shapes: Shape[]): Shape;
export function subtract(base: Shape, ...holes: Shape[]): Shape;
export function paint(canvas: Canvas, shape: Shape, style: Style): void;
export const COMMON: Record<
  | 'ink'
  | 'white'
  | 'blush'
  | 'heart'
  | 'heartLight'
  | 'gold'
  | 'goldLight'
  | 'water'
  | 'waterLight'
  | 'paper'
  | 'alert'
  | 'mint'
  | 'sky'
  | 'lilac'
  | 'shadow',
  string
>;
export function mix(a: string, b: string, t: number): string;
export function ramp(base: string): Required<Omit<Style, 'depth'>>;
export function drawFace(canvas: Canvas, look: Look & { x: number }, pose: Pose): void;
export function drawFx(canvas: Canvas, kind: string, x: number, y: number): void;
export const FX_KINDS: string[];
export const ANIMATION_SET: AnimationEntry[];
export function createStage(canvas: Canvas, pose: Pose): Stage;
export function renderFrame(def: PetDef, pose: Pose): Canvas;
export function renderPet(def: PetDef): {
  sheet: Canvas;
  preview: Canvas;
  animations: Record<string, unknown>;
};
export const SIZE: number;
export function writePack(directory: string, def: PetDef, lines?: unknown): unknown;
export function buildManifest(meta: PetMeta, animations: Record<string, unknown>): unknown;
export function toPng(canvas: Canvas): Buffer;
export function encodePng(width: number, height: number, rgba: Uint8Array): Buffer;
export function writeReview(file: string, def: PetDef, scale?: number): void;
