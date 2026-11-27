// The stimuli table from docs/EMOTION_ENGINE.md section 3.
import { BOND } from '../config';
import type { PulseEmotion } from './pulse';

export type Stimulus = {
  valence: number;
  energy: number;
  pulse?: PulseEmotion;
  bond?: number;
};

const row = (valence: number, energy: number, pulse?: PulseEmotion, bond?: number): Stimulus => ({
  valence,
  energy,
  ...(pulse && { pulse }),
  ...(bond !== undefined && { bond }),
});

export const STIMULI = {
  sessionStart: row(0.1, 0.3, 'excited', 0.2),
  firstSessionOfDay: row(0.1, 0.3, 'excited', 1),
  prompt: row(0.02, 0.1),
  newTool: row(0.02, 0.1),
  edit: row(0, 0.05),
  testPass: row(0.3, 0.15, 'happy', 0.3),
  testRelief: row(0.3, 0.15, 'relieved', 0.3),
  testFail: row(-0.25, 0.1, 'worried'),
  repeatedFail: row(-0.15, -0.05, 'sad'),
  error: row(-0.15, 0.05, 'worried'),
  commit: row(0.35, 0.2, 'proud', 0.5),
  push: row(0.25, 0.2, 'proud', 0.3),
  todoDone: row(0.3, 0.1, 'proud', 0.3),
  dangerous: row(-0.05, 0.3, 'startled'),
  needsInput: row(0, 0.2),
  turnDone: row(0.05, -0.05, undefined, 0.05),
  hover: row(0, 0.02),
  click: row(0.1, 0.05, 'happy', BOND.clickGain),
  pet: row(0.2, 0, 'loved', BOND.petGain),
  drag: row(0, 0.2, 'startled'),
} as const;

export type StimulusName = keyof typeof STIMULI;
