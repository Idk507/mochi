# Roadmap — Mochi

Work top to bottom. A phase is done only when all its acceptance criteria pass.
Tick boxes as you go and update "Current phase" in CLAUDE.md.

A ticked box means built **and** checked. _(written)_ means the code exists but has not run in the
environment it needs.

**Status 2026-11-27:** Phases 0, 1 and 2 meet their "Done when" on Windows. Real window clicks
and a short live Claude Code session passed there. Moving the window by dragging, the tray, the
Linux desktop, macOS and installers are still unverified.

---

## Phase 0 — Scaffold ✅
- [x] `npm init`, TypeScript strict config, ESLint + Prettier, Vitest
- [x] `electron-vite` app skeleton (main / preload / renderer)
- [x] esbuild configs for `src/hook` → `plugin/dist/hook.js` and `src/cli` → `dist/cli.js`
- [x] npm scripts from CLAUDE.md §4
- [x] `.gitignore`, `.editorconfig`, MIT `LICENSE`
- [x] `fixtures/` with one sample payload per hook event (fake data)

**Done when:** `npm run typecheck`, `npm test` (one dummy test), `npm run lint` and `npm run dev`
(an empty window) all work on Windows.

## Phase 1 — Event pipeline ✅
- [x] `src/core/events.ts` (types + zod) and `src/core/config.ts`
- [x] `src/hook/normalize.ts`: hook stdin → `PetEvent` (incl. command classification, todo counts)
- [x] `src/hook/index.ts`: read stdin, POST with a short timeout, always exit 0, silent
- [x] `src/main/server.ts`: local HTTP server, token auth, writes `daemon.json`
- [x] Events logged to `logs/mochi.log`
- [x] `npm run hook:simulate` replays fixtures
- [x] Verify hook names/fields against current Claude Code docs; record in ARCHITECTURE.md §4

**Done when:** unit tests cover `normalize` for every fixture; with the daemon off, the hook exits 0
in < 150 ms; with it on, simulated events appear in the log. (D11: the 150 ms limit applies to
what Claude Code waits for. A leftover `daemon.json` can keep a background hook up to 2 s.)
**Measured on Windows:** app off, p95 80–91 ms; app running, p95 98 ms. Under heavy load (tests in
parallel) total process time has reached about 265 ms. A live session dropped 2 of 10 events;
after D11 a second one delivered 6 of 6 (see ARCHITECTURE.md §4).

## Phase 2 — Brain (pure core) ✅
- [x] `activity.ts` state machine + aggregate priority
- [x] `emotion/` mood, stimuli, personality scaling, decay, label derivation
- [x] `bond.ts` bond, streaks, milestones (daily caps)
- [x] `speech.ts` + `lines/en.json` (≥ 10 lines per emotion)
- [x] `view.ts` → `PetViewState`
- [x] All tests listed in EMOTION_ENGINE.md §10

**Done when:** `src/core` coverage ≥ 90% and the ethics tests pass.

## Phase 3 — The body (overlay)
- [ ] Transparent, frameless, always-on-top window; drag to move; position saved _(window flags
  checked on Windows; dragging untested)_
- [ ] Click-through when not hovered _(starts click-through; hovering untested)_
- [x] Sprite generator (PET_PACK_SPEC §5) + pack loader with validation
- [ ] Sprite animator (loop / play-once-then-next) + blink _(renders in Electron; motion not
  watched)_
- [ ] Speech bubble with auto-hide _(renders in Electron; hiding not watched)_
- [x] Wire daemon → engine → IPC → renderer; 1 s tick loop
- [ ] Interactions: hover, click, double-click, drag _(click, double-click and drag reactions pass
  in Electron; hover and window movement untested)_

**Done when:** running real Claude Code with the hook configured manually in
`.claude/settings.json`, the pet visibly thinks, works, waves on permission prompts and celebrates
a passing test. Idle CPU < 1%.
**Measured on Windows:** idle CPU 0.10% of a 12-thread machine (1.15% of one core); memory 104 MB
private, 347 MB working set (includes shared memory).

## Phase 4 — Claude Code plugin
- [x] `plugin/.claude-plugin/plugin.json`
- [x] `plugin/hooks/hooks.json` for all mapped events (exec form, async)
- [ ] `plugin/skills/pet/SKILL.md` → `/mochi:pet` _(passes `plugin validate`, not run live)_
- [x] `mochi` CLI commands + `mochi doctor`
- [ ] Auto-start daemon from the hook if not running (detached, optional setting) _(written)_
- [x] `plugin/README.md` with install steps (local dir install + marketplace)

**Done when:** from a source checkout (`npm link`, `claude --plugin-dir ".\plugin"`) the pet reacts
without editing settings by hand.

## Phase 5 — Multi-session & polish
- [ ] Session panel (click pet): project, state, last activity, todo ring _(checked in a browser)_
- [ ] Tray menu; quiet & focus modes; size/opacity settings _(written)_
- [ ] Optional OS notification for needs-input/done _(written; terminal focus is not detected)_
- [x] Optional statusline mini-pet (`mochi statusline`)
- [x] Persistence migrations + `schemaVersion`

## Phase 6 — Personality & custom pets
- [x] Real art for `mochi`, `bolt` and `sprout`, plus `pebble`, `nimbus`, `ember`
- [ ] User pet packs from `~/.mochi/pets`; switch menu with previews _(written)_
- [ ] `/mochi:hatch-pet` skill _(template tested, not run inside Claude Code)_
- [x] Bond-level unlocks; milestones; daily recap bubble; time-of-day behaviour

## Phase 6b — Delight
- [x] Wardrobe (7 accessories, unlock rules, panel and CLI)
- [x] Focus timer
- [x] Particle effects
- [ ] Optional sounds _(written; not listened to)_

## Phase 6c — Assistant
- [x] Chat window, setup list, chat icon, tray entry, shortcut, `mochi chat`
- [ ] Approvals with a real Claude Code session _(tested with the real hook and a stand-in only)_
- [x] Start at sign-in on Windows (registry command runs; not tried after a reboot)
- [x] Live activity, turn summary and long-task check-in

## Phase 6d — Companion chat
- [x] Docked chat that follows the pet, minimise, restore and pop-out
- [x] Redesign: live pet header, step cards, streaming reply, Markdown, plan mode
- [x] Local assistant replies and commands
- [ ] Arrow opens a session in the Claude desktop app _(terminal launch tested; hand-off not run)_
- [ ] Spoken replies _(written; not listened to)_
- [ ] One-command installers _(written; not run on a clean machine)_
- [ ] Release workflow _(written; never triggered)_

## Phase 6e — Codex
- [x] Codex manifest, hooks, skill and marketplace; payload translation (Codex 0.171, Windows,
  stand-in model)
- [ ] A real interactive Codex session, including the trust step and a permission prompt
- [ ] macOS and Linux

## Phase 7 — Release
- [ ] electron-builder installers (Windows, macOS, Linux), auto-start on login (opt-in) _(configured)_
- [ ] README with GIF demo, architecture diagram, privacy section _(no GIF yet)_
- [ ] GitHub Actions: lint, typecheck, test on windows-latest, ubuntu-latest, macos-latest _(written)_
- [ ] A new user on a clean machine can install the app and plugin and see the pet react
- [ ] Optional: AI-generated lines (opt-in, privacy-safe) _(not built)_
- [ ] v1.0.0 tag and release notes
