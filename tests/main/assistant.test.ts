// Local assistant replies, Markdown, the streaming transcript, docking and chat wording.
import { describe, expect, it, vi } from 'vitest';
import {
  briefing,
  feelingIn,
  feelingReply,
  greeting,
  localIntent,
  wearReply,
} from '../../src/core/assistant';
import { parseStreamLine, type ChatState } from '../../src/core/chat';
import { parseMarkdown, speakable } from '../../src/core/markdown';
import { resumeCommand } from '../../src/main/claude/setup';
import { createTranscript } from '../../src/main/claude/transcript';
import { CHAT_MARGIN, CHAT_SIZE, dockChat, petBox } from '../../src/main/window/dock';
import { accentFor, moodLine, newReply, poseFor } from '../../src/renderer/logic/chatView';
import { session, view } from '../renderer/helpers';

describe('what Mochi answers by itself', () => {
  it.each([
    ['status', 'briefing'],
    ["What's happening?", 'briefing'],
    ['help', 'help'],
    ['timer 25', 'command'],
    ['wear party-hat', 'command'],
    ['switch to bolt', 'command'],
    ['hide', 'command'],
    ['thanks mochi', 'feeling'],
    ['ugh, stuck', 'feeling'],
  ])('%s stays local', (text, kind) => {
    expect(localIntent(text)?.kind).toBe(kind);
  });

  it.each([
    'fix the failing test',
    'why is it not working',
    'thanks, now please run the tests',
    'can you help me with this timer bug',
    'status of the payment module in checkout',
  ])('sends "%s" to Claude', (text) => {
    expect(localIntent(text)).toBeNull();
  });

  it('builds the commands the app understands', () => {
    expect(localIntent('start a focus timer')).toEqual({
      kind: 'command',
      command: { cmd: 'timer' },
    });
    expect(localIntent('stop timer')).toMatchObject({ command: { arg: 'off' } });
    expect(localIntent('quiet on')).toMatchObject({ command: { cmd: 'quiet', arg: 'on' } });
  });

  it('reads feelings and answers kindly', () => {
    expect(feelingIn('I am exhausted')).toBe('tired');
    expect(feelingIn('yay it works')).toBe('joy');
    expect(feelingIn('refactor the parser')).toBeNull();
    for (const feeling of ['hello', 'thanks', 'joy', 'frustrated', 'tired'] as const) {
      expect(feelingReply(feeling, () => 0.99).length).toBeGreaterThan(3);
    }
    expect([greeting(2), greeting(9), greeting(14), greeting(21)]).toEqual([
      'Working late?',
      'Good morning',
      'Good afternoon',
      'Good evening',
    ]);
  });

  it('explains how to earn a locked item', () => {
    const wardrobe = [
      { id: 'crown', name: 'Tiny crown', hint: 'Become best friends', unlocked: false },
      { id: 'beanie', name: 'Cosy beanie', hint: '', unlocked: true },
    ] as const;
    const dressed = view({ wardrobe: [...wardrobe] });
    expect(wearReply('crown', dressed)).toContain('Become best friends');
    expect(wearReply('beanie', dressed)).toBe('Wearing the cosy beanie.');
    expect(wearReply('none', dressed)).toBe('Taken off.');
    expect(wearReply('auto', dressed)).toContain('dress');
  });

  it('briefs on busy sessions', () => {
    const busy = view({ sessions: [session({ detail: 'Running tests' })] });
    expect(briefing(busy)).toContain('my-app: running tests');
    expect(briefing(view())).toContain('No Claude Code sessions are busy');
  });
});

describe('markdown', () => {
  it('reads paragraphs, lists, headings and code without making HTML', () => {
    const source = '# Title\nUse **bold** and `code` <b>x</b>\n\n- one\n- two\n```js\nlet a;\n```';
    expect(parseMarkdown(source).map((block) => block.type)).toEqual([
      'heading',
      'paragraph',
      'list',
      'code',
    ]);
    expect(speakable(source)).not.toContain('let a');
    expect(speakable('word '.repeat(200), 40).length).toBeLessThanOrEqual(43);
    expect(parseMarkdown('```\nunclosed')).toEqual([
      { type: 'code', text: 'unclosed', language: '' },
    ]);
  });
});

describe('streaming transcript', () => {
  it('shows a draft, replaces it, and closes steps', () => {
    vi.useFakeTimers();
    const changed = vi.fn();
    const transcript = createTranscript(changed);
    transcript.apply({ type: 'delta', text: 'Hel' });
    transcript.apply({ type: 'delta', text: 'lo' });
    vi.advanceTimersByTime(100);
    expect(changed).toHaveBeenCalledTimes(1);
    expect(transcript.draft()).toBe('Hello');
    transcript.apply({ type: 'text', text: 'Hello.' });
    expect(transcript.draft()).toBe('');
    transcript.apply({ type: 'tool', id: 't1', name: 'Bash', summary: 'ls' });
    transcript.apply({ type: 'toolDone', id: 't1', ok: false });
    transcript.apply({ type: 'tool', id: 't2', name: 'Read', summary: 'a' });
    transcript.apply({ type: 'delta', text: 'partial' });
    transcript.finish(false);
    expect(
      transcript.items().map((item) => (item.kind === 'step' ? item.status : item.text)),
    ).toEqual(['Hello.', 'failed', 'failed', 'partial']);
    vi.useRealTimers();
  });

  it('parses partial text and tool results', () => {
    const delta = { type: 'stream_event', event: { delta: { type: 'text_delta', text: 'a' } } };
    expect(parseStreamLine(JSON.stringify(delta))).toEqual([{ type: 'delta', text: 'a' }]);
    const content = [{ type: 'tool_result', tool_use_id: 't', is_error: true }];
    expect(parseStreamLine(JSON.stringify({ type: 'user', message: { content } }))).toEqual([
      { type: 'toolDone', id: 't', ok: false },
    ]);
  });
});

describe('docking beside the pet', () => {
  const area = { x: 0, y: 0, width: 1536, height: 816 };
  const pet = { width: 128, height: 128 };
  const windowAt = (x: number, y: number) => ({ x, y, width: 360, height: 480 });

  it('sits on the inner side with bottoms level', () => {
    const box = petBox(windowAt(1160, 320), 'bottom-right', pet);
    const { bounds, side } = dockChat(box, 'bottom-right', area);
    expect(side).toBe('left');
    expect(bounds.x + bounds.width - CHAT_MARGIN).toBeLessThanOrEqual(box.x);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(area.height);
  });

  it('flips for a pet on the left or at the top, and stays on screen', () => {
    const box = petBox(windowAt(16, 16), 'top-left', pet);
    const { bounds, side } = dockChat(box, 'top-left', area);
    expect(side).toBe('right');
    expect(bounds.x).toBeGreaterThanOrEqual(box.x + box.width - CHAT_MARGIN);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    const tiny = { x: 0, y: 0, width: 300, height: 300 };
    expect(dockChat(box, 'top-left', tiny).bounds).toMatchObject({ width: 300, height: 300 });
    expect(CHAT_SIZE.width).toBeLessThan(area.width);
  });

  it('changes sides when the preferred one has no room', () => {
    const box = { x: 100, y: 500, ...pet };
    expect(dockChat(box, 'bottom-right', area).side).toBe('right');
  });
});

describe('chat wording and continuing', () => {
  const chat = (changes: Partial<ChatState> = {}) =>
    ({ busy: false, approvals: [], items: [], ...changes }) as unknown as ChatState;

  it('acts out what the chat is doing', () => {
    expect(poseFor(chat())).toBeNull();
    expect(poseFor(chat({ busy: true }))).toBe('think');
    const step = { kind: 'step', id: 't', name: 'Bash', text: 'ls', status: 'running' } as const;
    expect(poseFor(chat({ busy: true, items: [step] }))).toBe('work');
    const approvals = [{ id: 'a', tool: 'Bash', detail: '' }];
    expect(poseFor(chat({ approvals }))).toBe('wave');
    expect(moodLine(view(), chat({ approvals }))).toBe('waiting for your OK');
    expect(moodLine(view({ emotion: 'proud' }), chat())).toBe('proud of that one');
    expect(accentFor('unknown')).toEqual(accentFor('mochi'));
  });

  it('notices a new reply to read aloud', () => {
    const after = chat({ items: [{ kind: 'claude', text: 'Done' }] });
    expect(newReply(chat(), after)).toBe('Done');
    expect(newReply(null, after)).toBeNull();
    expect(newReply(after, after)).toBeNull();
  });

  it('quotes the resume command safely', () => {
    expect(resumeCommand('C:\\a b\\claude.exe', 'id', "C:\\it's", 'win32')).toBe(
      "cd 'C:\\it''s'; & 'C:\\a b\\claude.exe' --resume 'id'",
    );
    expect(resumeCommand('/x/claude', 'id', "/it's", 'linux')).toContain("cd '/it'\\''s';");
  });
});
