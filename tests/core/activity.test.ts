import { describe, expect, it } from 'vitest';
import { HOUR, MINUTE, Pet, SECOND } from './helpers';

const activity = (pet: Pet) => pet.view().activity;

describe('activity state machine', () => {
  it('follows prompt, tool and turn events', () => {
    const pet = new Pet();
    pet.start();
    expect(activity(pet)).toBe('idle');
    pet.send('prompt');
    expect(activity(pet)).toBe('thinking');
    pet.send('tool_start', { tool: 'Bash' });
    expect(activity(pet)).toBe('working');
    expect(pet.view().sessions[0]?.tool).toBe('Bash');
    pet.send('tool_end', { tool: 'Bash' });
    expect(activity(pet)).toBe('thinking');
    pet.send('turn_done');
    expect(activity(pet)).toBe('done');
    expect(activity(pet.wait(2 * MINUTE - 1))).toBe('done');
    expect(activity(pet.wait(1))).toBe('idle');
  });

  it('stays working until every parallel tool has ended', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Read' });
    pet.send('tool_start', { tool: 'Grep' });
    pet.send('tool_end', { tool: 'Read' });
    expect(pet.view().sessions[0]).toMatchObject({ activity: 'working', tool: 'Grep' });
    pet.send('tool_end', { tool: 'Grep' });
    expect(activity(pet)).toBe('thinking');
  });

  it.each([
    ['tool_end for the same tool', 'tool_end', 'Bash', 'thinking'],
    ['a newer tool_start', 'tool_start', 'Read', 'working'],
    ['a prompt', 'prompt', undefined, 'thinking'],
    ['turn_done', 'turn_done', undefined, 'done'],
  ] as const)('leaves waiting on %s', (_, kind, tool, expected) => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Bash' });
    pet.wait(SECOND).send('needs_input', { tool: 'Bash' });
    expect(activity(pet)).toBe('waiting');
    pet.wait(SECOND).send(kind, { tool });
    expect(activity(pet)).toBe(expected);
  });

  it('keeps waiting when a different tool ends', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Read' });
    pet.send('tool_start', { tool: 'Bash' });
    pet.send('needs_input', { tool: 'Bash' });
    pet.send('tool_end', { tool: 'Read' });
    expect(activity(pet)).toBe('waiting');
  });

  it('lets any tool_end answer a request that named no tool, and keeps a named one', () => {
    const pet = new Pet();
    pet.send('needs_input');
    pet.send('tool_end', { tool: 'Edit' });
    expect(activity(pet)).toBe('thinking');
    pet.send('needs_input');
    pet.send('needs_input', { tool: 'Bash' });
    expect(pet.view().sessions[0]?.tool).toBe('Bash');
  });

  it('follows the newest request when two tools ask in turn', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Bash' });
    pet.send('tool_start', { tool: 'Edit' });
    pet.send('needs_input', { tool: 'Bash' });
    pet.send('needs_input', { tool: 'Edit' });
    pet.send('tool_end', { tool: 'Bash' });
    expect(activity(pet)).toBe('waiting');
    pet.send('tool_end', { tool: 'Edit' });
    expect(activity(pet)).toBe('thinking');
  });

  it('forgets a denied tool when the next one starts', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Bash' });
    pet.send('needs_input', { tool: 'Bash' });
    pet.send('tool_start', { tool: 'Read' });
    pet.send('tool_end', { tool: 'Read' });
    expect(activity(pet)).toBe('thinking');
  });

  it('calms a wait after 30 seconds, and waves again for a new one', () => {
    const pet = new Pet();
    pet.send('needs_input');
    expect(pet.wait(29 * SECOND).view().waitingCalm).toBe(false);
    expect(pet.wait(SECOND).view().waitingCalm).toBe(true);
    pet.send('needs_input', { session: 's2' });
    expect(pet.view().waitingCalm).toBe(false);
  });

  it('shows a tool error for 8 seconds, then what it would otherwise be', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Edit' });
    pet.send('tool_end', { tool: 'Edit', signal: { failed: true } });
    expect(pet.view().sessions[0]).toMatchObject({ activity: 'error', tool: null });
    pet.wait(SECOND).send('tool_start', { tool: 'Read' });
    expect(activity(pet)).toBe('error');
    expect(activity(pet.wait(7 * SECOND))).toBe('working');
  });

  it('shows waiting over an error', () => {
    const pet = new Pet();
    pet.send('tool_end', { tool: 'Edit', signal: { failed: true } });
    pet.send('needs_input');
    expect(activity(pet)).toBe('waiting');
  });

  it('ignores interrupted tools for both error and mood', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Bash' });
    const before = pet.view().mood;
    pet.ran({ failed: true, interrupted: true, commandClass: 'test', testResult: 'fail' });
    expect(activity(pet)).toBe('thinking');
    expect(pet.view().mood).toEqual(before);
    expect(pet.view().stats.testsFailed).toBe(0);
  });

  it('shows a failed turn as error for 8 seconds and then done', () => {
    const pet = new Pet();
    pet.send('prompt');
    pet.send('turn_done', { signal: { failed: true } });
    expect(activity(pet.wait(8 * SECOND - 1))).toBe('error');
    expect(activity(pet.wait(1))).toBe('done');
    expect(activity(pet.wait(2 * MINUTE - 1))).toBe('done');
    expect(activity(pet.wait(1))).toBe('idle');
  });

  it('clears an error when the user sends a new prompt', () => {
    const pet = new Pet();
    pet.send('turn_done', { signal: { failed: true } });
    pet.send('prompt');
    expect(activity(pet)).toBe('thinking');
  });

  it.each([
    ['thinking', 'prompt', 10],
    ['working', 'tool_start', 15],
    ['waiting', 'needs_input', 60],
  ] as const)('times %s out to idle', (state, kind, minutes) => {
    const pet = new Pet();
    pet.send(kind, { tool: 'Bash' });
    expect(activity(pet.wait(minutes * MINUTE - 1))).toBe(state);
    expect(activity(pet.wait(1))).toBe('idle');
  });

  it('drops silent sessions and removes ended ones after 30 seconds', () => {
    const pet = new Pet();
    pet.send('prompt', { session: 'quiet' });
    pet.send('prompt');
    pet.send('session_end');
    expect(pet.view().sessions).toHaveLength(2);
    expect(pet.wait(30 * SECOND).view().sessions).toHaveLength(1);
    expect(pet.wait(2 * HOUR).view().sessions).toHaveLength(0);
  });

  it('keeps done visible on an ended session and revives it on new work', () => {
    const pet = new Pet();
    pet.send('turn_done');
    pet.send('session_end');
    pet.send('session_end');
    pet.send('tool_end', { tool: 'Bash' });
    expect(activity(pet)).toBe('done');
    pet.send('prompt');
    expect(activity(pet.wait(MINUTE))).toBe('thinking');
  });

  it('ignores session_end for an unknown session', () => {
    const pet = new Pet();
    pet.send('session_end');
    expect(pet.view().sessions).toEqual([]);
  });

  it('does not change state on compact or subagent_done', () => {
    const pet = new Pet();
    pet.send('prompt');
    pet.send('compact');
    pet.send('subagent_done');
    pet.send('subagent_done', { agentId: 'a1' });
    expect(activity(pet)).toBe('thinking');
  });
});
