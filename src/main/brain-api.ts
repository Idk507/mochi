// The slice of core/brain the controller depends on, so tests can pass a stand-in.
import type * as Brain from '../core/brain';

export type BrainApi = Pick<
  typeof Brain,
  | 'createBrain'
  | 'applyEvent'
  | 'applyInteraction'
  | 'tick'
  | 'deriveView'
  | 'dismissBubble'
  | 'toPersisted'
  | 'startTimer'
  | 'stopTimer'
>;

export type BrainState = Brain.BrainState;
export type BrainResult = Brain.BrainResult;
