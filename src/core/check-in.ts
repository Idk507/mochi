// One friendly note when something has been running for a long time.
import { duration } from './activity/turn';
import type { BrainData } from './brain-state';
import { ACTIVITY } from './config';
import type { BrainContext } from './types';
import { sayIn } from './voice';

export function checkIn(brain: BrainData, ctx: BrainContext): BrainData {
  for (const session of brain.sessions.values()) {
    const { doing, base, project, sessionId } = session;
    if (!doing || base !== 'working' || ctx.now - doing.since < ACTIVITY.longTaskMs) continue;
    const key = `${sessionId}:${doing.since}`;
    if (brain.checkedIn === key) continue;
    const text = `Still ${doing.label.toLowerCase()} in ${project} (${duration(ctx.now - doing.since)})`;
    const spoken = sayIn(brain, [{ key: 'working', kind: 'speech', vars: {}, text }], ctx);
    // If the pet may not speak yet, try again on a later tick.
    return spoken.said ? { ...spoken.brain, checkedIn: key } : brain;
  }
  return brain;
}
