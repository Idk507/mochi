// Notifications for the host. Titles and bodies hold only project and tool names.
import type { ActivityChange } from './activity/tracker';
import type { PetEvent } from './events';
import type { BrainEffect } from './types';

export function effectsFor(event: PetEvent, change: ActivityChange): BrainEffect[] {
  const { sessionId, project } = event;
  if (change.enteredWaiting) {
    const tool = change.sessions.get(sessionId)?.waiting?.tool;
    return [
      {
        type: 'notify',
        reason: 'needs_input',
        title: `Needs you — ${project}`,
        body: tool
          ? `Claude is waiting on ${tool} in ${project}.`
          : `Claude is waiting in ${project}.`,
        sessionId,
      },
    ];
  }
  if (!change.turnEnded) return [];
  const failed = change.turnEnded === 'failed';
  return [
    {
      type: 'notify',
      reason: 'done',
      title: failed ? `Hit an error — ${project}` : `Done — ${project}`,
      body: failed ? `Claude stopped on an error in ${project}.` : `Claude finished in ${project}.`,
      sessionId,
    },
  ];
}
