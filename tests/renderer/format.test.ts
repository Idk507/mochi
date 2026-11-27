import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { planCommand } from '../../src/main/commands';
import { typed, visibleBubble } from '../../src/renderer/logic/bubbleRules';
import {
  hideCommand,
  modeCommand,
  notificationsCommand,
  rangeCommand,
  switchCommand,
} from '../../src/renderer/logic/commands';
import {
  chipDescription,
  percent,
  stateLine,
  streakText,
  timeSince,
  todoFraction,
} from '../../src/renderer/logic/format';
import { session, view } from './helpers';

describe('formatting', () => {
  it('describes elapsed time', () => {
    expect(timeSince(0, 2000)).toBe('just now');
    expect(timeSince(0, 42_000)).toBe('42s');
    expect(timeSince(0, 5 * 60_000)).toBe('5m');
    expect(timeSince(0, 65 * 60_000)).toBe('1h 05m');
    expect(timeSince(0, 49 * 3_600_000)).toBe('2d');
    expect(timeSince(5000, 0)).toBe('just now');
  });

  it('names the tool only while working', () => {
    expect(stateLine(session())).toBe('Working · Bash');
    expect(stateLine(session({ activity: 'waiting' }))).toBe('Needs you');
  });

  it('keeps progress within bounds', () => {
    expect(todoFraction({ done: 3, total: 7 })).toBeCloseTo(3 / 7);
    expect(todoFraction({ done: 1, total: 0 })).toBe(0);
    expect(todoFraction({ done: 9, total: 3 })).toBe(1);
    expect(percent(25, 100)).toBe(25);
    expect(percent(1, 0)).toBe(0);
  });

  it('writes kind streak and chip text', () => {
    expect(streakText(0)).toContain('next session');
    expect(streakText(7)).toBe('7-day streak');
    expect(chipDescription('Done — app', { done: 1, total: 2 }, 2)).toBe(
      'Done — app. 1 of 2 tasks done. 2 sessions. Open the panel',
    );
  });
});

describe('bubbles', () => {
  const bubble = { id: 'a', text: 'Hi', kind: 'speech', expiresAt: 100 } as const;
  const none = new Set<string>();

  it('shows a live bubble once, until dismissed or expired', () => {
    expect(visibleBubble(view({ bubble }), none, 50)).toEqual(bubble);
    expect(visibleBubble(view({ bubble }), new Set(['a']), 50)).toBeNull();
    expect(visibleBubble(view({ bubble }), none, 100)).toBeNull();
  });

  it('honours quiet and focus modes', () => {
    expect(visibleBubble(view({ bubble, quiet: true }), none, 0)).toBeNull();
    expect(visibleBubble(view({ bubble, focus: true }), none, 0)).toBeNull();
    const alert = { ...bubble, kind: 'alert' } as const;
    expect(visibleBubble(view({ bubble: alert, focus: true }), none, 0)).toEqual(alert);
  });

  it('types without splitting emoji', () => {
    const text = 'ok 👩‍💻!';
    expect(typed(text, 0, 10)).toBe('');
    expect(typed(text, 40, 10)).toBe('ok 👩‍💻');
    expect(typed(text, 999, 10)).toBe(text);
  });
});

describe('panel commands', () => {
  const commands = [
    modeCommand('quiet', false),
    modeCommand('focus', true),
    notificationsCommand(true),
    rangeCommand('scale', 1.25),
    rangeCommand('opacity', 0.7000000001),
    switchCommand('bolt'),
    hideCommand,
  ];

  it('are all accepted by the main process', () => {
    for (const command of commands) {
      expect(
        planCommand(command, DEFAULT_SETTINGS, () => true),
        command.cmd,
      ).toMatchObject({
        ok: true,
      });
    }
  });

  it('clamps slider values to what settings allow', () => {
    expect(rangeCommand('scale', 9).arg).toBe('scale=2');
    expect(rangeCommand('opacity', 0).arg).toBe('opacity=0.2');
  });
});
