// Chat: stream parsing, finding Claude Code, approvals, and the real runner and approval hook
// against a stand-in Claude (no model calls).
import { spawn } from 'node:child_process';
import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { decisionOutput, parseStreamLine, toolDetail, toolSummary } from '../../src/core/chat';
import { DEFAULT_SETTINGS } from '../../src/core/settings';
import { summarize, newTurn, activityLabel } from '../../src/core/activity/turn';
import { createApprovals } from '../../src/main/claude/approvals';
import { createChatController } from '../../src/main/claude/chat-controller';
import { claudeCandidates, findClaude } from '../../src/main/claude/locate';
import { turnArguments, type Runner } from '../../src/main/claude/runner';
import { checkClaude, installPlugin, signInCommand } from '../../src/main/claude/setup';
import { silentLogger } from '../../src/main/logger';
import { startDaemon } from '../../src/main/start-daemon';
import { checklist, folderLabel } from '../../src/renderer/logic/chatView';
import * as help from '../hook/helpers';
import { view } from '../renderer/helpers';

const line = (value: unknown) => JSON.stringify(value);

describe('stream parsing', () => {
  it('reads the session, text, tools and result', () => {
    expect(parseStreamLine(line({ type: 'system', subtype: 'init', session_id: 's' }))).toEqual([
      { type: 'session', sessionId: 's' },
    ]);
    const content = [
      { type: 'text', text: 'Hi' },
      { type: 'tool_use', name: 'Bash', input: { command: 'npm  test' } },
    ];
    expect(parseStreamLine(line({ type: 'assistant', message: { content } }))).toEqual([
      { type: 'text', text: 'Hi' },
      { type: 'tool', id: '', name: 'Bash', summary: 'npm test' },
    ]);
    expect(parseStreamLine(line({ type: 'result', is_error: false, total_cost_usd: 0.1 }))).toEqual(
      [{ type: 'done', ok: true, costUsd: 0.1, error: null }],
    );
    expect(parseStreamLine(line({ type: 'result', is_error: true, result: 'nope' }))).toMatchObject(
      [{ ok: false, error: 'nope' }],
    );
  });

  it('ignores noise and subagent chatter', () => {
    for (const text of ['', 'not json', '[1]', line({ type: 'other' })]) {
      expect(parseStreamLine(text)).toEqual([]);
    }
    const message = { content: [{ type: 'text', text: 'inner' }] };
    const nested = { type: 'assistant', parent_tool_use_id: 't', message };
    expect(parseStreamLine(line(nested))).toEqual([]);
  });

  it('shows a tool input in full before approval', () => {
    const command = `echo ${'x'.repeat(5000)} && rm -rf build`;
    expect(toolDetail({ command })).toContain('rm -rf build');
    expect(toolDetail({ file_path: 'a.txt', content: 'one\ntwo' })).toBe(
      'file_path: a.txt\ncontent:\none\ntwo',
    );
    expect(toolDetail(null)).toBe('null');
    expect(toolSummary('Bash', { command }).length).toBeLessThanOrEqual(160);
    expect(toolSummary('Custom', {})).toBe('Custom');
  });
});

describe('finding and setting up Claude Code', () => {
  it('prefers an explicit path, then PATH, then bundled copies, newest first', () => {
    const lists: Record<string, string[]> = {
      [join('A', 'Claude', 'claude-code')]: ['2.9.0', '2.10.0'],
      [join('A', 'Claude', 'claude-code', '2.10.0')]: ['hash'],
    };
    const where = {
      env: { PATH: 'bin', APPDATA: 'A', MOCHI_CLAUDE: 'mine.exe' },
      platform: 'win32' as const,
      home: 'H',
      isFile: (path: string) => path.includes('2.10.0') && path.includes('hash'),
      list: (directory: string) => lists[directory] ?? [],
    };
    const candidates = claudeCandidates(where);
    expect(candidates[0]).toBe('mine.exe');
    expect(candidates[1]).toBe(join('bin', 'claude.exe'));
    expect(findClaude(where)).toBe(
      join('A', 'Claude', 'claude-code', '2.10.0', 'hash', 'claude.exe'),
    );
    expect(findClaude({ ...where, isFile: () => false })).toBeNull();
  });

  it('keeps only yes or no from the sign-in status', async () => {
    const status = await checkClaude('claude', async (_file, args) => ({
      ok: true,
      output:
        args[0] === 'auth'
          ? '{"loggedIn":true,"email":"person@example.com"}'
          : args[0] === 'plugin'
            ? 'mochi@mochi-pet'
            : '2.1.330 (Claude Code)',
    }));
    expect(status).toMatchObject({ signedIn: true, pluginInstalled: true, version: '2.1.330' });
    expect(JSON.stringify(status)).not.toContain('example.com');
    expect((await checkClaude(null)).found).toBe(false);
  });

  it('installs the plugin and words the sign-in command per OS', async () => {
    const calls: string[] = [];
    const result = await installPlugin('claude', 'root', async (_file, args) => {
      calls.push(args.join(' '));
      return { ok: true, output: '' };
    });
    expect(result.ok).toBe(true);
    expect(calls).toEqual(['plugin marketplace add root', 'plugin install mochi@mochi-pet']);
    expect(signInCommand('C:\\a b\\claude.exe', 'win32')).toBe(
      '& "C:\\a b\\claude.exe" auth login',
    );
    expect(signInCommand('/a b/claude', 'linux')).toBe("'/a b/claude' auth login");
  });

  it('describes what is left to set up', () => {
    const base = {
      claude: { checked: true, found: false },
      folder: '',
    };
    expect(checklist(base as never)).toHaveLength(1);
    const ready = {
      claude: { checked: true, found: true, version: '2', signedIn: true, pluginInstalled: true },
      folder: 'C:\\code\\app',
    };
    expect(checklist(ready as never).every((check) => check.ok)).toBe(true);
    expect(folderLabel(ready.folder)).toBe('app');
    expect(folderLabel('')).toBe('Choose a folder');
  });
});

describe('approvals', () => {
  it('waits for an answer and refuses on silence', async () => {
    vi.useFakeTimers();
    const approvals = createApprovals(() => {}, 1000);
    const yes = approvals.ask('Bash', { command: 'ls' });
    approvals.decide(approvals.list()[0]!.id, true);
    expect(await yes).toBe(true);
    const silent = approvals.ask('Write', {});
    vi.advanceTimersByTime(1000);
    expect(await silent).toBe(false);
    const dropped = approvals.ask('Edit', {});
    approvals.denyAll();
    expect(await dropped).toBe(false);
    expect(approvals.list()).toEqual([]);
    vi.useRealTimers();
  });

  it('never skips permission prompts', () => {
    const args = turnArguments({
      claude: 'c',
      prompt: 'secret words',
      folder: '.',
      model: 'haiku',
      mode: 'manual',
      resume: 'r',
      approveHook: 'approve.js',
    });
    expect(args.join(' ')).toContain('--permission-mode manual');
    expect(args.join(' ')).toContain('--model haiku --resume r');
    expect(args.join(' ')).not.toMatch(/bypass|dangerously|secret words/);
    expect(args).toContain('--settings');
  });
});

describe('a chat turn', () => {
  function setup(folder = 'work') {
    const turns: { resume: string | null; emit: Parameters<Runner>[1] }[] = [];
    const settings = { ...DEFAULT_SETTINGS, chatFolder: folder };
    const attention = vi.fn();
    const commands: string[] = [];
    const chat = createChatController({
      runner: (turn, emit) => {
        turns.push({ resume: turn.resume, emit });
        return { cancel: vi.fn() };
      },
      approveHook: 'approve.js',
      open: () => ({ ok: true, message: 'opened' }),
      platform: 'win32',
      pet: {
        view: () => view(),
        command: (command) => {
          commands.push(command.cmd);
          return { ok: true, message: 'done' };
        },
        interact: (interaction) => void commands.push(interaction),
      },
      check: async () => ({
        checked: true,
        found: true,
        path: 'claude',
        version: '2',
        signedIn: true,
        pluginInstalled: true,
      }),
      install: async () => ({ ok: true, message: 'ok' }),
      getSettings: () => settings,
      changed: () => {},
      attention,
      isFolder: () => true,
    });
    return { chat, turns, settings, attention, commands };
  }

  it('runs one turn at a time and resumes only in the same folder', async () => {
    const { chat, turns, settings } = setup();
    await chat.recheck();
    chat.send('hello');
    chat.send('ignored while busy');
    expect(turns).toHaveLength(1);
    turns[0]!.emit({ type: 'session', sessionId: 's1' });
    turns[0]!.emit({ type: 'done', ok: true, costUsd: null, error: null });
    chat.send('again');
    expect(turns[1]!.resume).toBe('s1');
    chat.stop();
    settings.chatFolder = 'elsewhere';
    chat.send('new place');
    expect(turns[2]!.resume).toBeNull();
    chat.reset();
    expect(chat.state().items).toEqual([]);
  });

  it('only lets its own running session ask for approval', async () => {
    const { chat, turns, attention } = setup();
    await chat.recheck();
    const ask = (sessionId: string) => ({ sessionId, tool: 'Bash', input: {} });
    expect(await chat.requestApproval(ask('s1'))).toBe(false);
    chat.send('go');
    turns[0]!.emit({ type: 'session', sessionId: 's1' });
    expect(await chat.requestApproval(ask('other'))).toBe(false);
    const answer = chat.requestApproval(ask('s1'));
    expect(attention).toHaveBeenCalledOnce();
    chat.decide(chat.state().approvals[0]!.id, true);
    expect(await answer).toBe(true);
    chat.dispose();
  });

  it('asks for a folder and for Claude Code first', async () => {
    const { chat, turns } = setup('');
    chat.send('fix the bug');
    await chat.recheck();
    chat.send('fix the bug');
    expect(turns).toEqual([]);
    expect(chat.state().items.map((item) => item.kind)).toEqual(['note', 'error']);
  });
});

describe('the approval hook, end to end', () => {
  const home = help.tempDir('approve');
  const hook = join(home, 'approve.js');
  let stop: () => void;
  let allow = true;
  const seen: unknown[] = [];

  beforeAll(async () => {
    await build({
      entryPoints: [join(help.ROOT, 'src', 'hook', 'approve.ts')],
      outfile: hook,
      bundle: true,
      platform: 'node',
      format: 'cjs',
    });
    const never = () => {
      throw new Error('unused');
    };
    stop = startDaemon(
      join(home, 'daemon.json'),
      { handleEvent: never, handleCommand: never, status: never },
      silentLogger,
      { port: await help.deadPort(), fallbacks: 5 },
      async (request) => {
        seen.push(request);
        return allow;
      },
    );
    await vi.waitFor(() => statSync(join(home, 'daemon.json')));
  }, 60_000);
  afterAll(() => {
    stop();
    help.removeDir(home);
  });

  const run = (dir: string) =>
    new Promise<string>((resolve) => {
      const child = spawn(process.execPath, [hook], { env: { ...process.env, MOCHI_HOME: dir } });
      let out = '';
      child.stdout.on('data', (chunk: Buffer) => (out += chunk.toString()));
      child.on('close', () => resolve(out));
      child.stdin.end(
        line({ session_id: 's', tool_name: 'Bash', tool_input: { command: 'npm test' } }),
      );
    });

  it('prints the user’s answer', async () => {
    allow = true;
    expect(await run(home)).toBe(decisionOutput(true));
    allow = false;
    expect(await run(home)).toBe(decisionOutput(false));
    expect(seen[0]).toEqual({ sessionId: 's', tool: 'Bash', input: { command: 'npm test' } });
  });

  it('denies when Mochi cannot be reached', async () => {
    const empty = help.tempDir('approve-empty');
    writeFileSync(join(empty, 'daemon.json'), 'broken');
    expect(await run(empty)).toBe(decisionOutput(false));
    help.removeDir(empty);
  });
});

describe('live activity', () => {
  const event = (tool: string, signal = {}) => ({ tool, signal }) as never;

  it('names what is happening and sums up a turn', () => {
    expect(activityLabel(event('Edit', { fileExt: '.ts' }))).toBe('Editing .ts');
    expect(activityLabel(event('PowerShell', { commandClass: 'test' }))).toBe('Running tests');
    expect(activityLabel(event('Grep'))).toBe('Searching the code');
    expect(activityLabel(event('mcp__x'))).toBeNull();
    expect(summarize(newTurn(0), 1000)).toBeNull();
    const turn = { ...newTurn(0), edits: 1, commands: 2, testsFailed: 1 };
    expect(summarize(turn, 3_700_000)).toBe(
      'Done in 1h 1m: 1 edit, 2 commands, tests still failing',
    );
  });
});
