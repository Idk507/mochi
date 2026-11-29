# CLAUDE.md — Mochi 🍡

> Mochi is an emotional, functional desktop companion for Claude Code.
> A small animated pet floats on the desktop (always on top). It shows what every
> Claude Code session is doing (thinking, working, waiting for you, done, error) and it
> reacts with real emotions to how the coding session is going.

Read this file fully before every task. The detailed specs live in `docs/`:

| File | Read it when |
|---|---|
| `docs/PRD.md` | You need to know *what* to build and *why* (features, scope, non-goals) |
| `docs/ARCHITECTURE.md` | You touch the hook, daemon, IPC, event schema or folder layout |
| `docs/EMOTION_ENGINE.md` | You touch moods, reactions, speech lines, bond or personality |
| `docs/PET_PACK_SPEC.md` | You touch sprites, animations, `pet.json` or the hatch skill |
| `docs/ROADMAP.md` | You start a task: find the current phase and its acceptance criteria |
| `docs/DECISIONS.md` | You want to change a tech choice: check (and append) the decision log |

---

## 1. Current status

- **Current phase:** Phase 3 (The body). Phases 0–2 meet their "Done when" on Windows; code for
  later phases is written but not fully verified. Update this line when a phase is completed.
- Phase checklist lives in `docs/ROADMAP.md`; tick boxes there as you finish tasks.

## 2. Tech stack (do not change without adding an entry to docs/DECISIONS.md)

- **Language:** TypeScript (strict mode) everywhere. Node.js 22.12+ to build (D10).
- **Desktop overlay:** Electron (transparent, frameless, always-on-top window) built with `electron-vite`.
- **Renderer UI:** plain TypeScript + HTML/CSS (no React needed for v1). Canvas or CSS sprite animation.
- **Hook client:** a tiny Node script bundled to a single file with `esbuild` (no runtime deps).
- **CLI:** `mochi` command (Node, bundled with `esbuild`).
- **Tests:** Vitest. **Lint/format:** ESLint + Prettier.
- **Packaging:** `electron-builder` (Windows NSIS installer first; macOS later).

## 3. Development machine: Windows

The developer works on **Windows** (PowerShell). Always:
- Give PowerShell-compatible commands (`npm run x`, `$env:VAR="1"`, `Remove-Item -Recurse -Force`, not `rm -rf`).
- Use `path.join` / `os.homedir()` in code, never hard-coded `/` paths or `~`.
- Quote paths in hook commands (paths may contain spaces, e.g. `C:\Users\First Last\`).
- Data directory: `%USERPROFILE%\.mochi\` (in code: `path.join(os.homedir(), '.mochi')`).

## 4. Commands

```powershell
npm install            # install deps
npm run dev            # run the Electron overlay in dev mode (hot reload)
npm run build          # build app + hook + cli
npm test               # run Vitest once
npm run test:watch     # Vitest watch mode
npm run lint           # ESLint
npm run typecheck      # tsc --noEmit
npm run hook:simulate  # replay sample events from fixtures/ into the running daemon
```
(Create these scripts in Phase 0 if they do not exist yet.)

## 5. Folder layout

```
mochi/
├─ CLAUDE.md
├─ README.md
├─ docs/                      # specs (source of truth)
├─ src/
│  ├─ core/                   # PURE logic, no Electron/Node I/O: events, activity state machine, emotion engine
│  ├─ hook/                   # hook client: stdin JSON -> PetEvent -> POST to daemon (fail silently)
│  ├─ main/                   # Electron main: local HTTP daemon, window mgmt, tray, persistence
│  ├─ preload/                # contextBridge API exposed to renderer
│  ├─ renderer/               # pet UI: sprite animator, speech bubble, session panel
│  └─ cli/                    # `mochi` CLI: start, stop, status, wake, tuck, switch, quiet, doctor
├─ plugin/                    # the Claude Code plugin (hooks.json, /pet command, hatch skill)
├─ pets/                      # built-in pet packs (pet.json + spritesheet)
├─ fixtures/                  # sample hook payloads for tests and hook:simulate
└─ tests/
```

## 6. Golden rules

1. **Hooks must never slow down or break Claude Code.** Claude Code must never wait more than
   150 ms for the hook: a hook it waits for (`SessionEnd`) finishes within 150 ms, and every other
   hook runs `async` and gives up after 2 s (D11). Always swallow every error, `process.exit(0)`,
   and never print to stdout (stdout can be interpreted by Claude Code). If the daemon is down,
   drop the event silently.
2. **Privacy first.** Never send or store prompt text, file contents, or full command output.
   Only derived signals (tool name, file extension, exit code, test pass/fail, counts).
   Everything stays on the local machine. The daemon binds to `127.0.0.1` only and checks a token.
   The one exception is Mochi's chat (D13): text the user types there goes to their own Claude
   Code, is held in memory only, and is never logged or saved. In chat, Claude never acts without
   the user's approval where Claude Code would ask.
3. **`src/core` is pure.** No `fs`, no `electron`, no `Date.now()` inside logic: pass `now` and
   a seeded `rng` in. This keeps the emotion engine fully unit-testable.
4. **Kind pet, no guilt.** The pet never dies, never begs, never shames the user for breaks or
   bugs. No dark patterns. Late-night sessions get gentle concern at most. See EMOTION_ENGINE.md §7.
5. **Respect focus.** Speech bubbles are rate-limited; "quiet mode" and "focus mode" must be honoured everywhere.
6. **Original art only.** Never recreate existing characters or mascots (no Clippy, no brand mascots,
   no Codex pets). All built-in pets are original designs.
7. **Verify Claude Code APIs.** Hook event names and payload fields can change between versions.
   Before implementing or changing hook handling, check the current official docs
   (https://docs.claude.com/en/docs/claude-code/hooks and .../plugins) and record what you
   verified in `docs/ARCHITECTURE.md` §4.

## 7. How to work in this repo (workflow for Claude Code)

- Work **one phase at a time** from `docs/ROADMAP.md`. Do not start the next phase until the
  current phase's acceptance criteria pass.
- Inside a phase, work **one file at a time**: say what the file is for, write it, explain the key
  parts briefly, then move on. The developer is learning from this project.
- Before writing code for a task, state a short plan (files to touch, tests to add).
- Write or update tests in the same step as the logic in `src/core`.
- After each task: run `npm run typecheck`, `npm test`, `npm run lint`, and fix failures.
- Keep commits small, with conventional messages: `feat(core): add emotion decay`, `fix(hook): ...`.
- If a spec in `docs/` is wrong or missing something, update the doc in the same change and say so.

## 8. Code style

- `strict: true`, no `any` (use `unknown` + narrowing). Prefer `type` over `interface` for data.
- Named exports only. One responsibility per file; keep files under ~200 lines.
- Validate all external input (hook stdin, HTTP bodies, `pet.json`) with `zod`.
- Errors: in the hook, swallow. In the daemon, log to `%USERPROFILE%\.mochi\logs\mochi.log` and keep running.
- Constants (ports, timings, thresholds) live in `src/core/config.ts`, not scattered in code.
