// Opening a Claude Code session from the chat.
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { ChatState } from '../../src/core/chat';
import {
  canUseDesktop,
  createSessionOpener,
  decodeProject,
  encodeProject,
  findSessionFolder,
  terminalLaunch,
  type Folders,
} from '../../src/main/claude/open-session';
import { sessionChoices } from '../../src/renderer/logic/chatView';
import { removeDir, tempDir } from '../hook/helpers';
import { session, view } from '../renderer/helpers';

const ID = '1234abcd-0000-4000-8000-000000000001';

describe('finding a session folder', () => {
  it('walks real folders, using names only', () => {
    // Names with dashes, dots and spaces all encode to dashes, so the disk decides.
    // The walk matches real folder names, and Windows may report the temp folder in its short
    // form (RUNNER~1), so resolve it first.
    const base = realpathSync.native(tempDir('open'));
    const project = join(base, 'my-app', '.claude', 'work trees', 'a.b');
    mkdirSync(project, { recursive: true });
    mkdirSync(join(base, 'my'), { recursive: true });
    const projects = join(base, 'config', 'projects');
    const store = join(projects, encodeProject(project));
    mkdirSync(store, { recursive: true });
    writeFileSync(join(store, `${ID}.jsonl`), '');
    expect(findSessionFolder(ID, projects)).toBe(project);
    expect(findSessionFolder('ffffffff-missing', projects)).toBeNull();
    expect(findSessionFolder('../../etc', projects)).toBeNull();
    removeDir(base);
  }, 30_000);

  it('gives up when no folder matches', () => {
    const none: Folders = { list: () => [], isDirectory: () => false, exists: () => false };
    expect(decodeProject('C--nowhere', none)).toBeNull();
  });
});

describe('opening it', () => {
  it('offers the desktop app only where Claude Code does', () => {
    expect(canUseDesktop('win32', 'x64')).toBe(true);
    expect(canUseDesktop('darwin', 'arm64')).toBe(true);
    expect(canUseDesktop('win32', 'arm64')).toBe(false);
    expect(canUseDesktop('linux', 'x64')).toBe(false);
  });

  it('hides quoting from the Windows command line', () => {
    const run = terminalLaunch('C:\\a b\\claude.exe', "C:\\it's & more", ['--desktop'], 'win32');
    expect(run.file).toBe('cmd.exe');
    expect(run.args.join(' ')).not.toContain('&');
    const script = Buffer.from(run.args.at(-1)!, 'base64').toString('utf16le');
    expect(script).toContain("Set-Location -LiteralPath 'C:\\it''s & more'");
    expect(script).toContain("& 'C:\\a b\\claude.exe' '--desktop'");
    const mac = terminalLaunch('/x/claude', '/a "b"', ['--desktop'], 'darwin');
    expect(mac.args[1]).toContain('\\"b\\"');
  });

  it('runs --desktop --resume, or copies the command where that is unsupported', () => {
    const launch = vi.fn();
    const request = { claude: 'claude', sessionId: ID, folder: 'C:\\code' };
    const open = createSessionOpener({ platform: 'win32', arch: 'x64', env: {}, launch });
    expect(open(request).ok).toBe(true);
    const script = Buffer.from(launch.mock.calls[0]![1].at(-1), 'base64').toString('utf16le');
    expect(script).toContain(`'--desktop' '--resume' '${ID}'`);
    const linux = createSessionOpener({ platform: 'linux', arch: 'x64', env: {}, launch });
    expect(linux(request).copy).toContain(`'--resume' '${ID}'`);
    expect(open({ ...request, sessionId: 'x; rm -rf /' }).ok).toBe(false);
    const lost = createSessionOpener({
      platform: 'win32',
      arch: 'x64',
      env: {},
      launch,
      folders: { list: () => [], isDirectory: () => false, exists: () => false },
    });
    expect(lost({ ...request, folder: null }).ok).toBe(false);
    expect(launch).toHaveBeenCalledTimes(1);
  });

  it('lists this conversation, followed sessions and the folder', () => {
    const chat = { canContinue: true, folder: 'C:\\code\\app' } as ChatState;
    const followed = view({ sessions: [session({ sessionId: 'abc', activity: 'waiting' })] });
    expect(sessionChoices(chat, followed)).toEqual([
      { target: 'chat', label: 'This conversation' },
      { target: 'abc', label: 'my-app (needs you)' },
      { target: 'folder', label: 'New session in app' },
    ]);
    expect(sessionChoices(null, null)).toEqual([]);
  });
});
