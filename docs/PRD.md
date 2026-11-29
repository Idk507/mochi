# PRD — Mochi

## 1. Problem

Claude Code runs long, agentic tasks in a terminal. While it works, developers switch to other
windows and lose track of it: they miss the moment it needs permission or input, don't notice it
finished, and run several sessions with no overview. Long solo coding sessions also feel lonely
and flat.

Codex ships an animated "pet" overlay for this. Claude Code has no built-in equivalent; community
projects mostly live inside the terminal statusline, which is invisible once the terminal is hidden.

## 2. Goal

A desktop companion that is **useful first** (status at a glance, never miss "needs input") and
**delightful second** (believable emotions, personality, a bond that grows over time), without
ever getting in the way.

## 3. Users

- Primary: developers who use Claude Code in a terminal on Windows (then macOS/Linux).
- Secondary: people running several Claude Code sessions at once.

## 4. Features

### 4.1 Functional (MVP = P0)

| ID | Feature | Priority |
|---|---|---|
| F1 | Floating, transparent, always-on-top, draggable pet window that remembers its position | P0 |
| F2 | Live activity per session: thinking / working (with tool name) / waiting for user / done / error | P0 |
| F3 | "Needs you" alert: pet waves + bubble when Claude Code waits for permission/input | P0 |
| F4 | "Done" alert when a turn finishes while the terminal is not focused (optional OS notification) | P0 |
| F5 | Multi-session: aggregate state + click pet to open a small panel listing sessions (project folder, state, last activity) | P1 |
| F6 | Todo progress ring when Claude uses its todo list (e.g. 3/7) | P1 |
| F7 | Tray icon: wake/tuck, quiet mode, focus mode, switch pet, quit | P1 |
| F8 | `/pet` slash commands inside Claude Code | P1 |
| F9 | Click-through when not hovered, so the pet never blocks clicks | P1 |
| F10 | Optional terminal statusline mini-pet (emoji + state) for people who hide the overlay | P2 |
| F11 | Daily recap bubble ("We shipped 4 commits and fixed 2 failing tests today") | P2 |

### 4.2 Emotional

| ID | Feature | Priority |
|---|---|---|
| E1 | Mood model (valence + energy) driven by session events, decaying back to baseline | P0 |
| E2 | Emotion-specific animations: idle, blink, think, work, wave, celebrate, worried, sad, sleep, petted, dragged | P0 |
| E3 | Context reactions: tests pass → celebrate; tests/builds fail → worried; commit → proud; long idle → sleepy; session start → excited | P0 |
| E4 | Speech bubbles from line pools per emotion, rate-limited, never repeating recently used lines | P0 |
| E5 | Interactions: hover = notices you, click = happy, double-click = petted, drag = surprised | P1 |
| E6 | Personality traits per pet (cheer, energy, chattiness, curiosity) that change reactions | P1 |
| E7 | Bond level that grows with days together and good sessions; unlocks new lines/animations | P1 |
| E8 | Time awareness: morning greeting, gentle late-night concern, weekend mood | P2 |
| E9 | Memory of milestones (first commit together, 100 tests passed, 7-day streak) | P2 |
| E10 | Optional AI-written lines via a small model, opt-in, rate-limited, privacy-safe input only | P3 |

### 4.3 Customisation

| ID | Feature | Priority |
|---|---|---|
| C1 | 2–3 built-in original pets | P0 (1 pet), P1 (3 pets) |
| C2 | Custom pet packs from `%USERPROFILE%\.mochi\pets\<id>\` | P1 |
| C3 | `/hatch-pet` skill: generate a new pet (pixel sprite sheet via code + personality + lines) | P2 |
| C4 | Size, opacity, and position-anchor settings | P1 |

### 4.4 Delight

| ID | Feature | Priority |
|---|---|---|
| D1 | Wardrobe of original accessories, earned through bond and milestones, never taken away | P2 |
| D2 | Focus timer kept with the pet; stopping early has no consequence | P2 |
| D3 | Particle effects for commits, petting, recovery and sympathy | P2 |
| D4 | Optional synthesized chirps, off by default, silent in quiet mode | P2 |

Ideas not yet built: a daily diary page, a shareable "postcard" of the day, pets that visit
each other when several sessions run, seasonal scenery, a gentle roam mode, a pet pack gallery.

### 4.5 Assistant

| ID | Feature | Priority |
|---|---|---|
| A1 | Chat icon, tray entry and Ctrl/Cmd+Shift+M open a chat with the user's own Claude Code | P1 |
| A2 | Every action Claude would ask about is shown in full and needs Allow or Deny | P0 |
| A3 | Setup list: Claude Code found, signed in, pet connected, folder chosen | P1 |
| A4 | One-click quick tasks, model choice, stop and new conversation | P2 |
| A5 | Live activity ("Running tests"), a summary after each turn, a check-in on long tasks | P1 |
| A6 | Start when the user signs in to the computer | P1 |

## 5. Non-goals (v1)

- No cloud backend, accounts, or telemetry.
- No pet death, hunger meters, or guilt mechanics.
- No reading prompt text, code or full command output from observed sessions (the chat in 4.5
  handles only what the user types there and what Claude replies; see D13).
- No support for the Claude Code desktop/web app UIs (hooks run with the CLI; the overlay works
  anywhere hooks fire).

## 6. Success criteria

- Claude Code waits < 150 ms p95 for any Mochi hook; zero Claude Code errors caused by Mochi.
- User notices "needs input" within 5 s while in another app.
- Idle CPU < 1%, RAM < 150 MB for the overlay.
- Unit test coverage ≥ 90% for `src/core`.

## 7. Risks

| Risk | Mitigation |
|---|---|
| Hook API changes between Claude Code versions | Normalise payloads in one adapter (`src/hook/normalize.ts`), validate with zod, ignore unknown events |
| Pet becomes annoying | Rate limits, quiet/focus modes, celebrate only meaningful events |
| Windows always-on-top / transparency quirks | Spike in Phase 3 first; fallbacks documented in DECISIONS.md |
| Port conflicts | Port in config, fallback range, port written to `%USERPROFILE%\.mochi\daemon.json` |
