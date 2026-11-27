// Connects the speech director to the brain's state.
import { bondView } from './bond';
import type { BrainData } from './brain-state';
import { speak, type Candidate } from './speech';
import type { BrainContext } from './types';

export function sayIn(
  brain: BrainData,
  candidates: readonly Candidate[],
  ctx: BrainContext,
): { brain: BrainData; said: Candidate | null } {
  const userName = ctx.settings.userName.trim();
  const { voice, said } = speak(
    { ...brain.voice, recentLines: brain.saved.recentLines },
    candidates.map((c) => ({ ...c, vars: { ...c.vars, userName } })),
    bondView(brain.saved.bond).level,
    ctx,
  );
  if (!said) return { brain, said };
  const { recentLines, ...rest } = voice;
  return {
    brain: { ...brain, voice: rest, saved: { ...brain.saved, recentLines: [...recentLines] } },
    said,
  };
}
