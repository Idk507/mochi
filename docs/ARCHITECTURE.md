# Architecture — Mochi

## 1. Big picture

```
┌──────────────┐  stdin JSON   ┌──────────────┐  HTTP POST (127.0.0.1, token)  ┌───────────────────────────────┐
│ Claude Code  │ ────────────▶ │ hook client  │ ──────────────────────────────▶│ Mochi daemon (Electron main)  │
│ (any session)│  hook events  │ src/hook     │   fire-and-forget              │  ├─ SessionTracker (activity) │
└──────────────┘               └──────────────┘                                 │  ├─ EmotionEngine (mood/bond) │
                                                                                │  ├─ SpeechDirector (bubbles)  │
       ┌──────────────┐  HTTP (status/commands)                                 │  ├─ Persistence (~/.mochi)    │
       │ mochi CLI /  │ ──────────────────────────────────────────────────────▶│  └─ IPC → renderer            │
       │ /pet command │                                                         └──────────────┬────────────────┘
       └──────────────┘                                                                        │ IPC (PetViewState)
                                                                                ┌──────────────▼────────────────┐
                                                                                │ Renderer: sprite animator,    │
                                                                                │ speech bubble, session panel  │
                                                                                └───────────────────────────────┘
```

## 2. Components

### 2.1 Hook client — `src/hook/`
- Entry `index.ts`, bundled with esbuild to `plugin/dist/hook.js` (single file, no deps).
- Steps: read stdin → parse JSON → `normalize()` to `PetEvent` → read `daemon.json` in the data
  folder (port + token) → `POST /events` → `exit(0)`.
- Hard deadlines from process start (D11, `limits.ts`): background (`async`) hooks 2 s with up to
  1.5 s for the POST; `SessionEnd`, which Claude Code waits for, 150 ms with 60 ms for the POST.
- Never writes to stdout or stderr. Never throws.
- Auto-start: when `daemon.json` is missing or no connection can be made, and `launch.json` has
  `autoStart: true`, spawn the recorded command detached (throttled; the app is single-instance).
  Quitting Mochi from the tray or `mochi stop` turns this off until the next start.

### 2.2 Daemon — `src/main/`
- Runs inside the Electron main process (one app = daemon + window).
- `server.ts`: `node:http` server on `127.0.0.1:<port>` (default 47821, fallback +1..+10).
  On start writes `daemon.json` = `{ port, token, pid, version }`. Token = random 32 bytes hex.
- Routes:
  - `POST /events` → validate `PetEvent` (zod) → `SessionTracker` + `EmotionEngine`.
  - `GET /status` → sessions, mood, bond, current pet.
  - `POST /command` → `{ cmd, arg? }` with `cmd` one of `wake`, `tuck`, `toggle`, `switch`,
    `quiet`, `focus`, `set`, `timer`, `stop` (see `core/protocol.ts`).
  - Requests with an `Origin` header or a non-loopback `Host` are rejected.
- `controller.ts` (no Electron, testable): holds the brain and settings, ticks every 1 s.
- `persistence.ts`: debounce-saves `state.json`.
- `window/`: frameless, transparent, always on top, never focused except while the panel is open.
  Click-through uses `setIgnoreMouseEvents` on Windows and macOS and window shapes on Linux
  (which runs through X11 / XWayland). Dragging follows the cursor from the main process; on
  release the pet moves to the window corner that keeps the window on screen.
- `tray.ts`: tray menu. Everything in it is also available from the panel or the CLI, because
  some Linux desktops have no tray.

### 2.3 Core (pure) — `src/core/`
- `events.ts`: `PetEvent` type + zod schema.
- `activity.ts`: per-session activity state machine (§5).
- `emotion/`: mood model, stimuli table, decay, personality, bond (see EMOTION_ENGINE.md).
- `speech.ts`: picks lines, applies cooldowns and quiet/focus rules.
- `view.ts`: `deriveView(sessions, mood, settings) → PetViewState` (what the renderer draws).
- `config.ts`: all timings and thresholds.

### 2.4 Renderer — `src/renderer/`
- `animator.ts`: sprite-sheet player (rows = animations, frames, fps, loop / play-once-then-return).
- `bubble.ts`: speech bubble with typewriter effect and auto-hide.
- `panel.ts`: session list (click pet to toggle).
- Receives only `PetViewState` over IPC; contains no business logic.

### 2.5 CLI — `src/cli/`
`mochi start | stop | status | wake | tuck | toggle | switch <id> | quiet | focus | set key=value
| timer [minutes|off] | wear <item> | doctor [--pet <id>] | simulate [fixture] | statusline | help`
- `doctor` checks: Node version, data folder writable, daemon reachable, plugin files and built
  hook, and optionally one pet pack.

### 2.5b Chat assistant — `src/main/claude/`, `renderer/chat.*`
- `locate.ts` finds Claude Code (`MOCHI_CLAUDE`, `PATH`, usual folders, the desktop app's copy).
- `runner.ts` runs one turn; the prompt goes through stdin. `core/chat.ts` parses the stream.
- `approve.js` → `POST /approval` (token required, 256 KB limit) → shown only if it comes from
  the running chat session → `{ allow }`. It times out after 110 s as a deny. It is built to
  `dist/approve.js`, outside `plugin/`, because the plugin never registers or runs it.
- Print mode skips Claude Code's folder trust prompt, so Mochi asks before accepting a folder.
  Allow rules in the user's own settings still apply without asking.
- The conversation lives in memory. Closing the window hides it; quitting forgets it.
- `open-session.ts`: the header arrow runs `claude --desktop --resume <id>` in a new terminal
  (the command needs a TTY). The folder of a followed session is found by matching folder names
  against Claude Code's project list; transcripts are not read. Where the desktop hand-off is not
  offered (Linux, Windows on ARM) the terminal command is copied instead.

### 2.6 Claude Code plugin — `plugin/`
```
plugin/
├─ .claude-plugin/plugin.json  # manifest (only `name` is required); nothing else goes in this folder
├─ hooks/hooks.json            # registers hook.js for each event, under a top-level "hooks" key
├─ skills/pet/SKILL.md         # /mochi:pet → runs `mochi <subcommand>` via the shell tool
├─ skills/hatch-pet/SKILL.md   # /mochi:hatch-pet → creates a new pet pack
└─ dist/{hook,cli}.js          # built artifacts (committed: installed plugins cannot build)
```
The local marketplace manifest is `.claude-plugin/marketplace.json` at the project root
(install id `mochi@mochi-pet`). The same folder also serves Codex (§4b): `.codex-plugin/`,
`hooks/codex.json` and `codex-skills/`.
- Plugin skills and commands are always namespaced as `/<plugin>:<name>`, so the commands are
  `/mochi:pet` and `/mochi:hatch-pet`, not `/pet` and `/hatch-pet`.
- `commands/*.md` still loads, but the docs call it the older format and recommend `skills/`.
- Local testing: `claude --plugin-dir ".\plugin"`. Check with `claude plugin validate .` inside `plugin\`.

Hook command form: use **exec form** (`args`), which starts `node` directly with no shell, so paths
with spaces need no quoting. (Shell form would run through Git Bash, or PowerShell if Git Bash is
missing.)

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node",
            "args": ["${CLAUDE_PLUGIN_ROOT}/dist/hook.js"],
            "async": true
          }
        ]
      }
    ]
  }
}
```
Omit `matcher` so every tool (Bash, PowerShell, MCP, …) is seen.

Every event except `SessionEnd` is `async` (decision D6), so Claude Code never waits. Trade-offs:
events can arrive out of order, `timeout` is not enforced (the hook kills itself), and `-p` runs
cancel hooks still running at exit.

## 3. Event schema (`src/core/events.ts`)

```ts
export type PetEventKind =
  | 'session_start' | 'session_end'
  | 'prompt'                     // user sent a prompt
  | 'tool_start' | 'tool_end'    // around each tool call
  | 'needs_input'                // permission prompt / waiting for user
  | 'turn_done'                  // Claude finished responding
  | 'subagent_done'
  | 'compact'                    // context compaction
  | 'task_update';               // one task created or completed

export type PetEvent = {
  v: 1;
  ts: number;                    // ms epoch of the hook process start
  sessionId: string;
  project: string;               // basename of the project folder only (privacy)
  kind: PetEventKind;
  tool?: string;                 // e.g. "Bash", "PowerShell", "Edit"
  agentId?: string;              // set when the event comes from a subagent
  signal?: {
    fileExt?: string;            // ".ts" (never the full path)
    exitCode?: number;
    commandClass?: 'test' | 'build' | 'install' | 'git_commit' | 'git_push' | 'lint' | 'dangerous' | 'other';
    testResult?: 'pass' | 'fail';
    buildResult?: 'pass' | 'fail';
    todo?: { done: number; total: number };
    task?: { id: string; done: boolean };   // opaque id, never the title
    promptLength?: number;       // characters only, never the text
    failed?: boolean;
    interrupted?: boolean;
    source?: 'startup' | 'resume' | 'clear' | 'fork';   // session_start only
  };
};
```
`src/core/events.ts` is authoritative; its objects are strict, so extra fields are rejected.

`commandClass` is computed **inside the hook**, per command segment, for Bash and PowerShell.
Priority: dangerous > git_commit > git_push > test > build > lint > install > other. Dangerous
patterns are anchored (`rm -rf`, `Remove-Item -Recurse -Force`, `format C:`, `del /s`,
`git push --force`, `git reset --hard`), so `npm run format` is harmless. A test or build
**passes** only if the exit status really reflects it (not hidden by a later `|`, `;` or `||`,
not run in the background). It **fails** only when the error has an `Exit code N` line that can
be attributed to it. Otherwise no result is sent. The raw command is never sent.

## 4. Claude Code hook mapping (re-verify against current docs before changing hook code)

| Claude Code hook | → PetEvent kind | Notes |
|---|---|---|
| `SessionStart` | `session_start` | `source`: `startup`, `resume`, `clear`, `compact`, `fork`. Drop `compact` (not a new session) |
| `SessionEnd` | `session_end` | `reason` field. All `SessionEnd` hooks share a 1.5 s default budget |
| `UserPromptSubmit` | `prompt` | send `promptLength` only. Also fires on turns Claude Code starts itself (scheduled tasks, subagent reports, messages from other sessions) |
| `PreToolUse` | `tool_start` | classify the command for **`Bash` and `PowerShell`**. For `AskUserQuestion` / `ExitPlanMode` send `needs_input` instead (our design choice) |
| `PermissionRequest` | `needs_input` | **primary** "needs you" signal: fires as Claude Code is about to ask. No `tool_use_id`. Printing nothing leaves the normal permission flow untouched |
| `PostToolUse` | `tool_end` | **successful calls only**. Test command here → `testResult: 'pass'`, unless `tool_input.run_in_background` is true. TodoWrite → todo counts |
| `PostToolUseFailure` | `tool_end` + `failed: true` | top-level `error` string and optional `is_interrupt`. Shell errors normally start `Exit code N` → `exitCode`, and `testResult: 'fail'` for test commands. An interrupt is not a failure |
| `Notification` | `needs_input` | only when `notification_type` is `permission_prompt`, `elicitation_dialog`, `elicitation_url_dialog` or `agent_needs_input`. Ignore the rest, **including `idle_prompt`**. `permission_prompt` fires only after ~6 s |
| `Stop` | `turn_done` | does **not** fire on user interrupt. A non-empty `background_tasks` means background work is still running |
| `StopFailure` | `turn_done` + `failed: true` | fires instead of `Stop` on API errors (rate limit, server error, …) |
| `SubagentStop` | `subagent_done` | also fires for internal agents; drop events with an empty `agent_type` |
| `PreCompact` | `compact` | `trigger`: `manual` or `auto` |

**stdin fields.** Common: `session_id`, `prompt_id`, `transcript_path`, `cwd`, `scratchpad_dir`,
`permission_mode`, `effort`, `hook_event_name`; `agent_id` / `agent_type` inside subagents. Not every
event gets every field. Tool events add `tool_name`, `tool_input`, `tool_use_id`; `PostToolUse` adds
`tool_response` and `duration_ms`. Treat every field as optional; unknown events are ignored.

**Exit codes.** `tool_response` for Bash is `{ stdout, stderr, interrupted, isImage }`, with no exit
code. Success is implied by `PostToolUse`; a failing code is only in the `PostToolUseFailure` text.

**Never forward** (the hook builds `PetEvent` from an allow-list): `prompt`, `tool_input`,
`tool_response`, `error`, `error_details`, `message`, `title`, `session_title`,
`last_assistant_message`, `custom_instructions`, `transcript_path`, `agent_transcript_path`,
`background_tasks`, `session_crons`, `permission_suggestions`.

**Hook output.** Exit 0 and print nothing. Exit 2 blocks the action on many events, and plain stdout
from `SessionStart`, `UserPromptSubmit` or `PreCompact` is fed to Claude.

**Todo counts.** `TodoWrite` and the `Task*` tools are only on by default for Opus 4.7, Sonnet 4.6,
Haiku 4.5 and earlier. Newer models have neither unless the user opts in, so the todo ring may never
appear. With Task tools, `TaskCreated` / `TaskCompleted` fire, one task at a time. `TodoWrite` is
replaced by the Task tools unless `CLAUDE_CODE_ENABLE_TASKS=0`. The `todos` input shape is not in
the hooks reference.

**Verified against Claude Code version:** 2.1.330 (build on the dev machine). Official docs read
2026-11-27: `code.claude.com/docs/en/` `hooks`, `plugins/overview`, `plugins/components`,
`plugins/create`, `plugins/manifest-reference`, `skills`, `tools-reference` (the old
`docs.claude.com` links redirect there).

**Live check 2026-11-27 (2.1.330, headless, Windows, plugin loaded by `--plugin-dir`):** real
payloads matched this table for `SessionStart`, `UserPromptSubmit`, `PreToolUse`,
`PermissionRequest`, `PostToolUse`, `PostToolUseFailure` (Bash: first line `Exit code 1`), `Stop`,
`StopFailure` and `SessionEnd`. Still checked against the docs only: `Notification`, subagent,
compaction and task events.

**Lost events, fixed by D11:** in that session 2 of 10 events (the prompt and the first
`PreToolUse`) fired but never reached the app, most likely because of the single 150 ms deadline.
Replaying the captured payloads under heavy CPU load with the D11 limits delivered 53/54 background
events (0/54 before); idle, all were delivered. `SessionEnd` delivered 0/6 under that load, before
and after, because it keeps 150 ms.

**Live re-check after D11:** a one-command session with the `PowerShell` tool delivered 6 of 6
events. A failing `npm test` arrived as `PostToolUseFailure` with first line `Exit code 1`, so the
PowerShell assumption holds.

Both skills set `disable-model-invocation: true`, so the plugin adds nothing to Claude's context.

**Differences from the first draft of this mapping:**
1. Added `PermissionRequest`, `PostToolUseFailure`, `StopFailure`.
2. `PostToolUse` no longer reports failures or exit codes.
3. `Notification` is filtered by type; mapping all of it made idle sessions look "waiting".
4. The `PowerShell` tool must be classified like `Bash` (it can be the primary shell on Windows).
5. `SessionStart` also fires after compaction and `/clear`.
6. `TodoWrite` is off by default on newer models.
7. Plugin commands are namespaced (`/mochi:pet`); `skills/` replaces `commands/`; hooks use exec form.

**Also handled:** `TaskCreated` / `TaskCompleted` → `task_update` (the daemon counts by id).

**Known gaps:** internal agents in `--agent` sessions report a non-empty `agent_type`, so the
`SubagentStop` filter misses them; `TaskCompleted` also fires when a teammate ends a turn with
tasks in progress.

### 4b. Codex hook mapping (D15)

Checked on 2026-11-29 against <https://learn.chatgpt.com/docs/hooks.md> and captured from Codex
0.171.0-alpha on Windows, using a throwaway `CODEX_HOME` and a local stand-in model.

- `plugin/.codex-plugin/plugin.json` points at `hooks/codex.json` and `codex-skills/`; Codex then
  loads neither the Claude Code hooks nor its skills. Marketplace: `.agents/plugins/marketplace.json`.
- `command` is one string. `${PLUGIN_ROOT}` expanded on Windows; `async: true` runs in the
  background. Hooks are skipped until the user trusts them.
- Events used: `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `PreToolUse`,
  `PermissionRequest`, `PostToolUse`, `PreCompact`, `SubagentStop`, `Stop`. `Interrupt` is unused.
- The shell tool is reported as `Bash` with `tool_input.command`, and on Windows runs PowerShell.
- `PostToolUse` also fires for failed commands, and `tool_response` is the output text with **no
  exit status**. So `codex.ts` drops the command from finished shell calls: no pass, fail, commit
  or push is ever claimed. Reading the transcript for the status was rejected (privacy).
- `apply_patch` carries the patch in `tool_input.command`; its response starts `Exit code: N`.
- `request_user_input` seen in `PreToolUse` → `needs_input`. `update_plan` (todo counts) and
  `spawn_agent` come from the docs and were not captured, nor was `PermissionRequest`.
- In `codex exec`, an async `Stop` is cut off when the process exits (a waited-for `Stop`
  arrived 3 of 3 times). Kept async so Codex never waits; interactive sessions are unverified.

## 5. Activity state machine (per session)

```
            prompt                tool_start
  idle ─────────────▶ thinking ─────────────▶ working(tool)
                         ▲  ◀─────────────────────┘ all tools ended
          needs_input    │
  (any) ─────────────▶ waiting      left on: that tool ending, a newer tool_start,
  (any) ─ turn_done ─▶ done            prompt or turn_done
  done ── 2 min ─────▶ idle         session_end → removed after 30 s
```

- `tool_end` with `failed` (not interrupted) shows `error` for 8 s over whatever comes next.
  `turn_done` with `failed` shows `error`, then `done`.
- Quiet sessions fall back to `idle`: thinking 10 min, working 15 min, waiting 60 min. Silent
  sessions are dropped after 2 h.
- After 30 s of waiting, the wave softens to a calm pose (no hook reports an approval).
- Subagent events keep the session alive but only change its state for `needs_input`.
- Stale events (older `ts` than already applied) never change state, but still reach emotions.

**Aggregate display priority** across sessions: `waiting > error > working > thinking > done > idle`.
`docs/EMOTION_ENGINE.md` §11 has the full rules.

## 6. Persistence (`%USERPROFILE%\.mochi\`)

The folder is `.mochi` in the home folder on every OS (`MOCHI_HOME` overrides it).

```
daemon.json      # port, token, pid (written by daemon)
launch.json      # how to start the app again (written by the app, read by hook and CLI)
state.json       # mood, bond, milestones, stats, settings, window position, current pet
pets\<id>\       # custom pet packs
logs\mochi.log   # rotating, 1 MB x 3
```
`state.json` carries a `schemaVersion`; add a migration function whenever the shape changes.

## 7. Security

- Bind `127.0.0.1` only. Require `Authorization: Bearer <token>` on every route.
- Max body 8 KB; reject anything that fails zod validation.
- Renderer: `contextIsolation: true`, `nodeIntegration: false`, strict CSP, no remote content.
- Pet packs are data only (JSON + images). Never execute code from a pet pack.
