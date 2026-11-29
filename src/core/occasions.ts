// Which things are worth saying about an event, most important first.
import type { ActivityChange } from './activity/tracker';
import type { LocalTime } from './clock';
import { WELLBEING } from './config';
import type { PulseEmotion } from './emotion/pulse';
import type { PetEvent } from './events';
import type { PersistedBrain } from './persisted';
import type { Facts } from './progress';
import type { Candidate, LineVars } from './speech';
import { FOCUSED_SILENCE_MS, OCCASIONS } from './tuning';

export type Moment = {
  event: PetEvent;
  change: ActivityChange;
  saved: PersistedBrain;
  facts: Facts;
  local: LocalTime;
  /** Age of the event's session. */
  sessionAgeMs: number;
  /** Time since the pet last spoke, or null if it never has. */
  silenceMs: number | null;
  milestones: readonly string[];
  /** The emotion pulse this event produced. */
  feeling: PulseEmotion | null;
  vars: LineVars;
};

export function lateNightDue({ saved, local, sessionAgeMs, event }: Moment): boolean {
  const { lateNightStartMinutes, lateNightEndMinutes, longSessionMs } = WELLBEING;
  return (
    event.kind !== 'session_end' &&
    local.minutes >= lateNightStartMinutes &&
    local.minutes < lateNightEndMinutes &&
    sessionAgeMs > longSessionMs &&
    saved.lateNightDay !== local.day
  );
}

export function recapDue({ saved, local, change }: Moment): boolean {
  const { today } = saved;
  return (
    change.turnEnded !== null &&
    local.minutes >= OCCASIONS.recapFromMinutes &&
    !today.recapShown &&
    today.commits + today.testsFixed > 0
  );
}

function greeting({ facts, local }: Moment): string | null {
  if (!facts.firstStartOfDay) return null;
  const { dayStartMinutes, morningEndMinutes } = OCCASIONS;
  if (local.minutes < dayStartMinutes) return null;
  if (local.weekend) return 'weekend';
  return local.minutes < morningEndMinutes ? 'morning' : null;
}

/** Quieter things to say when the event produced no emotion pulse. */
function chatter({ event, facts, silenceMs }: Moment): string | null {
  if (facts.newTool || facts.newProject) return 'curious';
  if (event.kind === 'session_start') return 'content';
  const editing = event.kind === 'tool_start' && /^(Edit|Write|MultiEdit)$/.test(event.tool ?? '');
  return editing && (silenceMs === null || silenceMs >= FOCUSED_SILENCE_MS) ? 'focused' : null;
}

export function candidatesFor(moment: Moment): Candidate[] {
  const { change, facts, feeling, milestones, vars } = moment;
  const list: Candidate[] = [];
  const add = (key: string | null, kind: Candidate['kind'] = 'speech') => {
    if (key) list.push({ key, kind, vars });
  };
  if (change.enteredWaiting) add('alert', 'alert');
  if (milestones.length) add('milestone', 'milestone');
  if (recapDue(moment)) add('recap', 'recap');
  if (lateNightDue(moment)) add('lateNight');
  if (facts.welcomeBack) add('welcomeBack');
  add(greeting(moment));
  if (change.turnEnded === 'ok') {
    // A summary of the work beats a cheerful line.
    const text = change.turnSummary;
    if (text) list.push({ key: 'done', kind: 'done', vars, text });
    else add('done', 'done');
  }
  add(feeling ?? chatter(moment));
  return list;
}
