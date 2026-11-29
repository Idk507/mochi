// Words, colours and poses for the chat window. Pure.
import type { ChatState } from '../../core/chat';
import type { AnimationName } from '../../core/petpack';
import type { Emotion, PetViewState } from '../../core/types';

export type Check = { ok: boolean; text: string };

export function checklist({ claude, folder }: ChatState): Check[] {
  if (!claude.checked) return [{ ok: false, text: 'Checking Claude Code...' }];
  if (!claude.found) {
    return [
      {
        ok: false,
        text: 'Claude Code was not found. Install it (or the Claude desktop app), then check again.',
      },
    ];
  }
  const signedIn = claude.signedIn;
  return [
    { ok: true, text: `Claude Code ${claude.version ?? ''} found`.replace('  ', ' ') },
    {
      ok: signedIn === true,
      text:
        signedIn === true
          ? 'Signed in'
          : signedIn === false
            ? 'Not signed in yet'
            : 'Sign-in not checked yet',
    },
    {
      ok: claude.pluginInstalled === true,
      text:
        claude.pluginInstalled === true
          ? 'Pet connected to your sessions'
          : 'Pet not connected to your sessions yet',
    },
    { ok: folder !== '', text: folder ? 'Folder chosen' : 'Choose a folder (button above)' },
  ];
}

/** The last part of a path, whichever slash it uses. */
export function folderLabel(folder: string): string {
  const name = folder.split(/[\\/]/).filter(Boolean).at(-1);
  return folder ? (name ?? folder) : 'Choose a folder';
}

const MOODS: Record<Emotion, string> = {
  content: 'here with you',
  focused: 'heads down with you',
  curious: 'curious',
  excited: 'excited!',
  happy: 'happy',
  proud: 'proud of that one',
  relieved: 'relieved',
  worried: 'a little worried',
  sad: 'feeling for you',
  alert: 'something needs you',
  sleepy: 'a bit sleepy',
  startled: 'whoa!',
  loved: 'feeling loved',
};

export function moodLine(view: PetViewState | null, chat: ChatState | null): string {
  if (chat?.approvals.length) return 'waiting for your OK';
  if (chat?.busy) return 'working on it';
  return view ? MOODS[view.emotion] : 'here with you';
}

/** While the chat is active, the pet acts out the chat; otherwise null (follow its mood). */
export function poseFor(chat: ChatState): AnimationName | null {
  if (chat.approvals.length) return 'wave';
  if (!chat.busy) return null;
  const running = chat.items.some((item) => item.kind === 'step' && item.status === 'running');
  return running ? 'work' : 'think';
}

export function workingLabel({ items }: ChatState): string {
  const running = items.findLast((item) => item.kind === 'step' && item.status === 'running');
  return running?.kind === 'step' ? `Using ${running.name}` : 'Thinking';
}

/** The text of a reply that has just arrived (from Claude or Mochi), if any. */
export function newReply(previous: ChatState | null, next: ChatState): string | null {
  if (!previous || next.items.length <= previous.items.length) return null;
  const fresh = next.items
    .slice(previous.items.length)
    .filter((item) => item.kind === 'claude' || item.kind === 'mochi');
  return fresh.length ? fresh.map((item) => item.text).join('\n') : null;
}

export type SessionChoice = { target: string; label: string };

/** What the "open in Claude Code" arrow can open, most relevant first. */
export function sessionChoices(chat: ChatState | null, view: PetViewState | null): SessionChoice[] {
  const choices: SessionChoice[] = [];
  if (chat?.canContinue) choices.push({ target: 'chat', label: 'This conversation' });
  for (const session of view?.sessions ?? []) {
    const state = session.activity === 'waiting' ? 'needs you' : session.activity;
    choices.push({ target: session.sessionId, label: `${session.project} (${state})` });
  }
  if (chat?.folder) {
    choices.push({ target: 'folder', label: `New session in ${folderLabel(chat.folder)}` });
  }
  return choices;
}

const ACCENTS: Record<string, { accent: string; soft: string }> = {
  mochi: { accent: '#d6457a', soft: '#ffe3ee' },
  bolt: { accent: '#2f7fd1', soft: '#dcedff' },
  sprout: { accent: '#2f8f4e', soft: '#def3e3' },
  pebble: { accent: '#5d7287', soft: '#e3ebf2' },
  nimbus: { accent: '#6a62c9', soft: '#e7e5ff' },
  ember: { accent: '#d9591f', soft: '#ffe6d6' },
};

export function accentFor(petId: string): { accent: string; soft: string } {
  return ACCENTS[petId] ?? ACCENTS['mochi']!;
}
