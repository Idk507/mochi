// End to end without a window: built hook process → HTTP daemon → controller → real brain → view.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as brain from '../../src/core/brain';
import { linePoolsSchema } from '../../src/core/lines';
import en from '../../src/core/lines/en.json';
import type { PetViewState } from '../../src/core/types';
import { createController, type Controller } from '../../src/main/controller';
import { silentLogger } from '../../src/main/logger';
import { createPetPacks } from '../../src/main/pets/pack-loader';
import { startDaemon } from '../../src/main/start-daemon';
import { dataPaths } from '../../src/shared/paths';
import * as help from '../hook/helpers';
import { bundleHook, runHook } from '../hook/runHook';

const SECRET = 'TOP-SECRET-do-not-leak';
const home = help.tempDir('e2e');
const paths = dataPaths({ MOCHI_HOME: home });
/** Every distinct moment, kept so a UI harness can replay them (MOCHI_E2E_VIEWS=<file>). */
const moments: Record<string, PetViewState> = {};
let controller: Controller;
let stopDaemon: () => void;
let hook = '';
let received = 0;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
async function until(check: () => boolean, ms = 1000): Promise<boolean> {
  for (let waited = 0; waited < ms; waited += 10) {
    if (check()) return true;
    await wait(10);
  }
  return check();
}

/** Runs the hook as Claude Code would. A busy machine may drop an event, so try again. */
async function fire(event: string, extra: Record<string, unknown> = {}): Promise<void> {
  const payload = JSON.stringify({
    session_id: 'e2e',
    cwd: '/work/my-app',
    hook_event_name: event,
    ...extra,
  });
  const before = received;
  for (let attempt = 0; attempt < 8; attempt++) {
    const result = await runHook(hook, home, payload);
    expect(result).toMatchObject({ code: 0, stdout: '', stderr: '' });
    if (await until(() => received > before, 300)) return;
  }
  throw new Error(`${event} never reached the daemon`);
}

function look(name: string): PetViewState {
  const view = controller.view();
  moments[name] = view;
  return view;
}

const bash = (command: string) => ({ tool_name: 'Bash', tool_input: { command } });

beforeAll(async () => {
  hook = await bundleHook(home);
  const real = createController(
    {
      brain,
      packs: createPetPacks({
        builtInDir: join(help.ROOT, 'pets'),
        userDir: paths.pets,
        logger: silentLogger,
      }),
      baseLines: linePoolsSchema.parse(en),
      logger: silentLogger,
      save: () => {},
      host: { view: () => {}, pet: () => {}, settings: () => {}, notify: () => {}, quit: () => {} },
    },
    null,
  );
  controller = real;
  stopDaemon = startDaemon(
    paths.daemon,
    {
      handleEvent: (event) => {
        real.handleEvent(event);
        received += 1;
      },
      handleCommand: real.handleCommand,
      status: real.status,
    },
    silentLogger,
    // A free port, so a Mochi already running on this machine is left alone.
    { port: await help.deadPort(), fallbacks: 5 },
  );
  expect(
    await until(() => {
      try {
        return readFileSync(paths.daemon, 'utf8').includes('port');
      } catch {
        return false;
      }
    }),
  ).toBe(true);
}, 60_000);

afterAll(() => {
  stopDaemon();
  controller.stop();
  const dump = process.env['MOCHI_E2E_VIEWS'];
  if (dump) writeFileSync(dump, JSON.stringify(moments, null, 2));
  help.removeDir(home);
});

describe('a coding session, from hook to pet', { timeout: 60_000 }, () => {
  it('greets, thinks and works', async () => {
    await fire('SessionStart', { source: 'startup' });
    expect(look('start').emotion).toBe('excited');
    await fire('UserPromptSubmit', { prompt: SECRET });
    expect(look('thinking')).toMatchObject({ activity: 'thinking' });
    await fire('PreToolUse', bash(`npm test -- ${SECRET}`));
    expect(look('working')).toMatchObject({
      activity: 'working',
      headline: 'Working · Bash — my-app',
    });
  });

  it('waves when Claude needs permission', async () => {
    await fire('PermissionRequest', bash('npm test'));
    const view = look('needs-you');
    expect(view).toMatchObject({ activity: 'waiting', emotion: 'alert' });
    expect(view.bubble?.kind).toBe('alert');
  });

  it('cheers a passing test and drops the alert', async () => {
    await fire('PostToolUse', { ...bash('npm test'), tool_response: { stdout: SECRET } });
    const view = look('tests-passed');
    expect(view.activity).toBe('thinking');
    expect(view.stats.testsPassed).toBe(1);
    expect(view.bubble?.kind).not.toBe('alert');
  });

  it('worries about a failing test', async () => {
    await fire('PreToolUse', bash('npm test'));
    await fire('PostToolUseFailure', {
      ...bash('npm test'),
      error: `Exit code 1\n${SECRET}`,
    });
    const view = look('tests-failed');
    expect(view.activity).toBe('error');
    expect(view.stats.testsFailed).toBe(1);
  });

  it('is proud of a commit', async () => {
    await fire('PreToolUse', bash(`git commit -m "${SECRET}"`));
    await fire('PostToolUse', { ...bash(`git commit -m "${SECRET}"`), tool_response: {} });
    expect(look('commit').stats.commits).toBe(1);
  });

  it('says when the turn is done, then forgets the session', async () => {
    await fire('Stop', { last_assistant_message: SECRET });
    // The earlier failure stays on screen for its full 8 s, then "done" shows through.
    expect(await until(() => controller.view().activity === 'done', 12_000)).toBe(true);
    expect(look('done').headline).toBe('Done — my-app');
    await fire('SessionEnd', { reason: 'other' });
    expect(controller.status().stats.sessions).toBe(1);
  });

  it('never keeps anything private', () => {
    const everything = JSON.stringify([controller.snapshot(), controller.status(), moments]);
    expect(everything).not.toContain(SECRET);
    expect(everything).not.toContain('/work/');
  });
});
