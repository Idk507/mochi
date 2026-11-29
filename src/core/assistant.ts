// What Mochi can handle by itself, without calling Claude (so it costs nothing): feelings,
// greetings, a status briefing and pet commands. Pure; the text is not stored.
import type { Command } from './protocol';
import type { PetViewState } from './types';
import { ITEM_IDS } from './wardrobe';

export type Feeling = 'hello' | 'thanks' | 'joy' | 'frustrated' | 'tired';

export type LocalIntent =
  | { kind: 'feeling'; feeling: Feeling }
  | { kind: 'briefing' }
  | { kind: 'help' }
  | { kind: 'command'; command: Command };

const FEELINGS: [Feeling, RegExp][] = [
  ['thanks', /\b(thanks|thank you|thx|good job|well done|love you)\b/],
  ['frustrated', /\b(ugh|argh|frustrat\w*|annoy\w*|stuck|hate this|not working)\b/],
  ['tired', /\b(tired|exhausted|sleepy|burn(ed|t) out|long day)\b/],
  ['joy', /\b(yay|woohoo|hooray|awesome|it works|we did it)\b/],
  ['hello', /^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/],
];

export function feelingIn(text: string): Feeling | null {
  const plain = text.toLowerCase().trim();
  return FEELINGS.find(([, pattern]) => pattern.test(plain))?.[0] ?? null;
}

const COMMANDS: [RegExp, (match: RegExpMatchArray) => Command][] = [
  [
    /^(?:start )?(?:a )?timer(?: for)? (\d{1,3})(?: ?min(?:ute)?s?)?$/,
    (m) => ({ cmd: 'timer', arg: m[1] }),
  ],
  [/^(?:start )?(?:a )?(?:focus )?timer$/, () => ({ cmd: 'timer' })],
  [/^(?:stop|cancel) (?:the )?timer$/, () => ({ cmd: 'timer', arg: 'off' })],
  [
    new RegExp(`^wear (?:the |a )?(${ITEM_IDS.join('|')}|auto|none)$`),
    (m) => ({ cmd: 'set', arg: `outfit=${m[1]}` }),
  ],
  [/^switch(?: pet)? to ([a-z0-9-]{1,32})$/, (m) => ({ cmd: 'switch', arg: m[1] })],
  [/^quiet(?: mode)?(?: (on|off))?$/, (m) => ({ cmd: 'quiet', arg: m[1] })],
  [/^focus(?: mode)?(?: (on|off))?$/, (m) => ({ cmd: 'focus', arg: m[1] })],
  [/^(?:hide|tuck away|go to sleep)$/, () => ({ cmd: 'tuck' })],
];

/**
 * Null means "this is for Claude". Feelings stay local only when the message is short and
 * nothing but small talk, so a real request is never swallowed.
 */
export function localIntent(text: string): LocalIntent | null {
  const plain = text
    .toLowerCase()
    .trim()
    .replace(/[.!?,]+$/, '');
  if (
    /^(?:mochi )?(?:status|briefing|what'?s (?:happening|up|going on)|how are we doing)$/.test(
      plain,
    )
  ) {
    return { kind: 'briefing' };
  }
  if (/^(?:help|what can you do)$/.test(plain)) return { kind: 'help' };
  for (const [pattern, command] of COMMANDS) {
    const match = plain.match(pattern);
    if (match) return { kind: 'command', command: command(match) };
  }
  const feeling = feelingIn(plain);
  const smallTalk =
    plain.split(/\s+/).length <= 4 && !/\b(fix|run|why|how|please|can you)\b/.test(plain);
  return feeling && smallTalk ? { kind: 'feeling', feeling } : null;
}

const REPLIES: Record<Feeling, string[]> = {
  hello: ['Hello! I am right here.', 'Hey you. What shall we build?', 'Hi! Ready when you are.'],
  thanks: ['Any time. That made my day.', 'Aww. Happy to help.', 'Teamwork!'],
  joy: ['Yes! Look at us go.', 'That is worth a little dance.', 'Wonderful!'],
  frustrated: [
    'That sounds annoying. We can take it one step at a time.',
    'Stuck is part of it. Want to describe what you see?',
    'I am with you. Shall we look at the last error together?',
  ],
  tired: [
    'Long one, huh? A short break counts as progress.',
    'Be kind to yourself. We can pick up wherever you like.',
    'Water and a stretch? I will keep your place.',
  ],
};

export function feelingReply(feeling: Feeling, rng: () => number): string {
  const choices = REPLIES[feeling];
  return choices[Math.floor(rng() * choices.length)] ?? choices[0]!;
}

/** What to say after "wear ...": a locked item explains how to earn it. */
export function wearReply(choice: string, view: PetViewState): string {
  const item = view.wardrobe.find((entry) => entry.id === choice);
  if (!item) return choice === 'none' ? 'Taken off.' : 'I will dress for the moment.';
  return item.unlocked
    ? `Wearing the ${item.name.toLowerCase()}.`
    : `The ${item.name.toLowerCase()} is not earned yet. Unlock it: ${item.hint}.`;
}

export const HELP_TEXT = [
  'Ask me anything and Claude Code will work on it in your folder.',
  'These I do myself, free: "status", "timer 25", "stop timer", "wear party-hat",',
  '"switch to bolt", "quiet on", "focus on", "hide".',
].join('\n');

/** A greeting and the state of play, for the top of the chat. */
export function greeting(hour: number): string {
  if (hour < 5) return 'Working late?';
  if (hour < 12) return 'Good morning';
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

export function briefing(view: PetViewState): string {
  const active = view.sessions.filter((session) => session.activity !== 'idle');
  const lines = active.length
    ? active.map((s) => {
        const state =
          s.activity === 'waiting' ? 'needs you' : (s.detail ?? s.activity).toLowerCase();
        return `${s.project}: ${state}`;
      })
    : ['No Claude Code sessions are busy right now.'];
  const { testsPassed, testsFailed, commits } = view.stats;
  lines.push(
    `Together so far: ${commits} commits, ${testsPassed} passing and ${testsFailed} failing test runs.`,
  );
  lines.push(`${view.bond.levelName}, ${view.streakDays}-day streak.`);
  if (view.timer) lines.push('A focus timer is running.');
  return lines.join('\n');
}
