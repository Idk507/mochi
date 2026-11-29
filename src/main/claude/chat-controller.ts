// Holds the conversation (in memory only) and runs one turn at a time. No Electron.
import { statSync } from 'node:fs';
import { briefing, feelingReply, HELP_TEXT, localIntent, wearReply } from '../../core/assistant';
import type { ApprovalRequest, ChatEvent, ChatState, ClaudeStatus } from '../../core/chat';
import type { Command, CommandResponse } from '../../core/protocol';
import type { Settings } from '../../core/settings';
import type { Interaction, PetViewState } from '../../core/types';
import { createApprovals } from './approvals';
import type { OpenRequest, OpenResult } from './open-session';
import type { Runner, RunningTurn } from './runner';
import { resumeCommand, signInCommand } from './setup';
import { createTranscript } from './transcript';

export const MAX_PROMPT = 20_000;

/** What Mochi can do without Claude. */
export type PetControl = {
  view(): PetViewState;
  command(command: Command): CommandResponse;
  interact(interaction: Interaction): void;
};

export type ChatDeps = {
  runner: Runner;
  approveHook: string;
  platform: NodeJS.Platform;
  pet: PetControl;
  rng?: () => number;
  open(request: OpenRequest): OpenResult;
  check(): Promise<ClaudeStatus>;
  install(claude: string): Promise<{ ok: boolean; message: string }>;
  getSettings(): Settings;
  changed(state: ChatState): void;
  /** An approval arrived: bring the chat to the user. */
  attention(): void;
  isFolder?(path: string): boolean;
};

const isDirectory = (path: string): boolean => {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
};

export function createChatController(deps: ChatDeps) {
  const isFolder = deps.isFolder ?? isDirectory;
  const rng = deps.rng ?? Math.random;
  let claude: ClaudeStatus = {
    checked: false,
    found: false,
    path: null,
    version: null,
    signedIn: null,
    pluginInstalled: null,
  };
  let turn: RunningTurn | null = null;
  let sessionId: string | null = null;
  /** The folder the current session belongs to: a session is only resumed there. */
  let sessionFolder = '';

  const state = (): ChatState => {
    const settings = deps.getSettings();
    return {
      claude,
      folder: settings.chatFolder,
      model: settings.chatModel,
      mode: settings.chatMode,
      voice: settings.chatVoice,
      busy: turn !== null,
      items: transcript.items(),
      draft: transcript.draft(),
      approvals: approvals.list(),
      startAtLogin: settings.launchAtLogin,
      signInCommand: claude.path ? signInCommand(claude.path, deps.platform) : null,
      canContinue: sessionId !== null && turn === null,
    };
  };
  const publish = (): void => deps.changed(state());
  const approvals = createApprovals(publish);
  const transcript = createTranscript(publish);
  const add = transcript.add;

  function receive(event: ChatEvent): void {
    if (event.type === 'session') sessionId = event.sessionId;
    else if (event.type !== 'done') transcript.apply(event);
    else {
      turn = null;
      approvals.denyAll();
      transcript.finish(event.ok);
      if (event.error) add('error', event.error);
      else if (event.costUsd !== null) add('note', `Reported cost $${event.costUsd.toFixed(4)}`);
      else publish();
    }
  }

  const stop = (): void => {
    if (!turn) return;
    turn.cancel();
    turn = null;
    approvals.denyAll();
    transcript.finish(false);
    add('note', 'Stopped.');
  };

  function run(command: Command): string {
    const choice = command.arg?.startsWith('outfit=') ? command.arg.slice('outfit='.length) : null;
    // A locked item is not saved as the choice, so the current outfit stays on.
    const locked = deps.pet.view().wardrobe.some((item) => item.id === choice && !item.unlocked);
    if (choice !== null && locked) return wearReply(choice, deps.pet.view());
    const { ok, message } = deps.pet.command(command);
    return ok && choice !== null ? wearReply(choice, deps.pet.view()) : message;
  }

  /** True when Mochi answered by itself, which costs nothing. */
  function answerLocally(prompt: string): boolean {
    const intent = localIntent(prompt);
    if (!intent) return false;
    add('you', prompt);
    if (intent.kind === 'help') add('mochi', HELP_TEXT);
    else if (intent.kind === 'briefing') add('mochi', briefing(deps.pet.view()));
    else if (intent.kind === 'command') add('mochi', run(intent.command));
    else {
      if (intent.feeling === 'thanks') deps.pet.interact('pet');
      if (intent.feeling === 'joy') deps.pet.interact('click');
      add('mochi', feelingReply(intent.feeling, rng));
    }
    return true;
  }

  function askClaude(prompt: string): void {
    const { chatFolder: folder, chatModel: model, chatMode: mode } = deps.getSettings();
    if (!claude.checked) return add('note', 'Still checking Claude Code. Try again shortly.');
    if (!claude.path) return add('error', 'Claude Code was not found. See the setup above.');
    if (!folder || !isFolder(folder)) return add('error', 'Choose a folder first.');
    if (folder !== sessionFolder) sessionId = null;
    sessionFolder = folder;
    add('you', prompt);
    const request = { claude: claude.path, prompt, folder, model, mode, resume: sessionId };
    let running = true;
    const started = deps.runner({ ...request, approveHook: deps.approveHook }, (event) => {
      if (event.type === 'done') running = false;
      receive(event);
    });
    // A runner may finish before returning (for example when it cannot start).
    turn = running ? started : null;
    publish();
  }

  return {
    state,
    publish,
    stop,
    async recheck(): Promise<void> {
      claude = await deps.check();
      publish();
    },
    send(text: string): void {
      const prompt = text.trim();
      if (!prompt || prompt.length > MAX_PROMPT || turn) return;
      if (!answerLocally(prompt)) askClaude(prompt);
    },
    reset(): void {
      stop();
      sessionId = null;
      transcript.clear();
    },
    decide(id: string, allow: boolean): void {
      approvals.decide(id, allow);
    },
    /**
     * Opens this conversation, the chat folder, or a followed session in Claude Code. Only ids
     * the pet currently knows are accepted.
     */
    openSession(target: string): OpenResult | null {
      if (!claude.path) return null;
      const folder = deps.getSettings().chatFolder;
      let request: OpenRequest | null = null;
      if (target === 'chat' && sessionId && !turn) {
        request = { claude: claude.path, sessionId, folder: sessionFolder };
      } else if (target === 'folder' && folder) {
        request = { claude: claude.path, sessionId: null, folder };
      } else if (deps.pet.view().sessions.some((s) => s.sessionId === target)) {
        request = { claude: claude.path, sessionId: target, folder: null };
      }
      if (!request) {
        add('note', 'Send a message or choose a folder first, then I can open it.');
        return null;
      }
      const result = deps.open(request);
      add(result.ok || result.copy ? 'note' : 'error', result.message);
      return result;
    },
    /** The command that continues this conversation in a terminal. */
    resumeCommand(): string | null {
      if (!sessionId || !claude.path) return null;
      return resumeCommand(claude.path, sessionId, sessionFolder, deps.platform);
    },
    /** Only the running chat session may ask; anything else is refused. */
    requestApproval(request: ApprovalRequest): Promise<boolean> {
      if (!turn || request.sessionId !== sessionId) return Promise.resolve(false);
      const answer = approvals.ask(request.tool, request.input);
      deps.attention();
      return answer;
    },
    async installPlugin(): Promise<void> {
      if (!claude.path) return;
      add('note', 'Connecting the pet to Claude Code...');
      const result = await deps.install(claude.path);
      add(result.ok ? 'note' : 'error', result.message);
      claude = await deps.check();
      publish();
    },
    dispose(): void {
      turn?.cancel();
      turn = null;
      approvals.denyAll();
    },
  };
}

export type ChatController = ReturnType<typeof createChatController>;
