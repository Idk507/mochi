import { describe, expect, it } from 'vitest';
import { MINUTE, Pet, SECOND } from './helpers';

const activity = (pet: Pet) => pet.view().activity;
const agent = { agentId: 'a1' };

describe('subagent events', () => {
  it('only refresh the session', () => {
    const pet = new Pet();
    pet.send('prompt');
    pet.wait(9 * MINUTE).send('tool_start', { tool: 'Bash', ...agent });
    pet.send('tool_end', { tool: 'Bash', signal: { failed: true }, ...agent });
    expect(activity(pet.wait(9 * MINUTE))).toBe('thinking');
  });

  it('can ask for input, answered only by that agent', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Task' });
    pet.wait(SECOND).send('needs_input', { tool: 'Bash', ...agent });
    expect(activity(pet)).toBe('waiting');
    pet.send('tool_end', { tool: 'Bash', agentId: 'a2' });
    pet.send('tool_end', { tool: 'Bash' });
    pet.send('tool_start', { tool: 'Bash' });
    pet.send('tool_end', { tool: 'Bash' });
    pet.send('needs_input');
    expect(activity(pet)).toBe('waiting');
    pet.send('tool_end', { tool: 'Bash', ...agent });
    expect(activity(pet)).toBe('working');
  });

  it('returns to the earlier state once answered', () => {
    const pet = new Pet();
    pet.send('turn_done');
    pet.send('needs_input', { tool: 'Bash', ...agent });
    pet.send('needs_input', { tool: 'Bash', ...agent });
    pet.send('tool_end', { tool: 'Bash', ...agent });
    expect(activity(pet)).toBe('done');
  });

  it('goes back to thinking when the earlier tool has finished meanwhile', () => {
    const pet = new Pet();
    pet.send('tool_start', { tool: 'Task' });
    pet.send('needs_input', { tool: 'Bash', ...agent });
    pet.send('tool_end', { tool: 'Task' });
    pet.send('tool_end', { tool: 'Bash', ...agent });
    expect(activity(pet)).toBe('thinking');
  });

  it('hands the wait to a main-thread request that names a tool', () => {
    const pet = new Pet();
    pet.send('needs_input', { tool: 'Bash', ...agent });
    pet.send('needs_input', { tool: 'Edit' });
    pet.send('tool_end', { tool: 'Edit' });
    expect(activity(pet)).toBe('thinking');
  });

  it('ignores stale requests and stale answers', () => {
    const pet = new Pet();
    const early = pet.now;
    pet.wait(SECOND).send('prompt');
    pet.send('needs_input', { ts: early, ...agent });
    expect(activity(pet)).toBe('thinking');
    pet.send('needs_input', { tool: 'Bash', ...agent });
    pet.send('tool_end', { tool: 'Bash', ts: early, ...agent });
    expect(activity(pet)).toBe('waiting');
  });
});

describe('stale events', () => {
  it('do not change activity but still count', () => {
    const pet = new Pet();
    const early = pet.now;
    pet.wait(SECOND).send('turn_done');
    pet.passTests({ ts: early });
    pet.send('needs_input', { ts: early });
    expect(activity(pet)).toBe('done');
    expect(pet.view().stats.testsPassed).toBe(1);
  });

  it('still feed the mood on a late turn_done, without a done alert', () => {
    const pet = new Pet();
    const early = pet.now;
    pet.wait(SECOND).send('prompt');
    const before = pet.view().bond.value;
    expect(pet.send('turn_done', { ts: early })).toEqual([]);
    expect(pet.view().bond.value).toBeGreaterThan(before);
    expect(activity(pet)).toBe('thinking');
  });

  it('are judged per session', () => {
    const pet = new Pet();
    const early = pet.now;
    pet.wait(SECOND).send('prompt');
    pet.send('prompt', { session: 's2', ts: early });
    expect(pet.view().sessions.map((s) => s.activity)).toEqual(['thinking', 'thinking']);
  });
});

describe('aggregate view', () => {
  it('sorts by priority and then by most recent', () => {
    const pet = new Pet();
    pet.send('prompt', { session: 'think-old' });
    pet.wait(SECOND).send('prompt', { session: 'think-new' });
    pet.send('turn_done', { session: 'done' });
    pet.send('tool_start', { session: 'work', tool: 'Bash' });
    pet.send('tool_end', { session: 'err', tool: 'Bash', signal: { failed: true } });
    pet.send('needs_input', { session: 'wait' });
    pet.start({ session: 'idle' });
    expect(pet.view().sessions.map((s) => s.sessionId)).toEqual([
      'wait',
      'err',
      'work',
      'think-new',
      'think-old',
      'done',
      'idle',
    ]);
    expect(activity(pet)).toBe('waiting');
  });

  it.each([
    ['needs_input', undefined, 'Needs you — proj'],
    ['tool_start', 'Bash', 'Running a command — proj'],
    ['prompt', undefined, 'Thinking — proj'],
    ['turn_done', undefined, 'Done — proj'],
  ] as const)('writes a headline for %s', (kind, tool, expected) => {
    const pet = new Pet();
    pet.send(kind, { tool, project: 'proj' });
    expect(pet.view().headline).toBe(expected);
  });

  it('writes error headlines, counts extra sessions and is null when idle', () => {
    const pet = new Pet();
    pet.start({ session: 'idle' });
    expect(pet.view().headline).toBeNull();
    pet.send('turn_done', { project: 'proj', signal: { failed: true } });
    expect(pet.view().headline).toBe('Hit an error — proj');
    pet.send('prompt', { session: 's2' });
    pet.send('prompt', { session: 's3' });
    expect(pet.view().headline).toBe('Hit an error — proj (+2 more)');
  });
});

describe('notify effects', () => {
  it('fires once when a session starts waiting, naming only project and tool', () => {
    const pet = new Pet();
    expect(pet.send('needs_input', { tool: 'Bash' })).toEqual([
      {
        type: 'notify',
        reason: 'needs_input',
        title: 'Needs you — my-app',
        body: 'Claude is waiting on Bash in my-app.',
        sessionId: 's1',
      },
    ]);
    expect(pet.send('needs_input', { tool: 'Bash' })).toEqual([]);
    expect(pet.send('needs_input', { session: 's2' })[0]?.body).toBe(
      'Claude is waiting in my-app.',
    );
  });

  it('fires on turn_done, including a failed one', () => {
    const pet = new Pet();
    expect(pet.send('turn_done')[0]).toMatchObject({ reason: 'done', title: 'Done — my-app' });
    expect(pet.send('turn_done', { signal: { failed: true } })[0]).toMatchObject({
      reason: 'done',
      title: 'Hit an error — my-app',
    });
    expect(pet.send('prompt')).toEqual([]);
  });
});
