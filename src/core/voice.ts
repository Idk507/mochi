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
  // A running focus timer hushes small talk, exactly like focus mode.
  const settings = brain.timer ? { ...ctx.settings, focus: true } : ctx.settings;
  const { voice, said } = speak(
    { ...brain.voice, recentLines: brain.saved.recentLines },
    candidates.map((c) => ({ ...c, vars: { ...c.vars, userName } })),
    bondView(brain.saved.bond).level,
    { ...ctx, settings },
  );
  if (!said) return { brain, said };
  const { recentLines, ...rest } = voice;
  return {
    brain: { ...brain, voice: rest, saved: { ...brain.saved, recentLines: [...recentLines] } },
    said,
  };
}
