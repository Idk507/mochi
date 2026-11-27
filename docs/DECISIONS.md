# Decision Log — Mochi

Append a new entry whenever a significant technical choice is made or changed. Never delete old ones.

---

### D1 — Electron for the overlay
- **Date:** project start
- **Decision:** Electron + electron-vite.
- **Why:** transparent always-on-top windows work well on Windows; one language (TypeScript)
  for hook, daemon, CLI and UI; huge ecosystem.
- **Alternatives:** Tauri (lighter, but needs Rust), Python + PyQt (second language, packaging pain).
- **Revisit if:** RAM use is above 150 MB idle → consider Tauri.

### D2 — Local HTTP daemon instead of file watching
- **Decision:** hook POSTs to `127.0.0.1` with a token.
- **Why:** instant delivery, easy to test, no file-lock issues on Windows.
- **Alternative:** hook appends JSONL to a file that the app watches (kept as an idea for an offline fallback).

### D3 — Signals, not content
- **Decision:** the hook derives signals (command class, exit code, counts) and drops raw content.
- **Why:** privacy, and it makes the pet safe to run on work machines.

### D4 — Rule-based emotions first, AI lines later
- **Decision:** deterministic emotion engine and handwritten line pools; LLM lines are optional (Phase 7).
- **Why:** predictable, testable, free, works offline.

### D5 — No guilt mechanics
- **Decision:** the pet never dies or punishes absence.
- **Why:** a companion should feel good, not manipulative.

### D6 — Async hooks with a 150 ms process deadline
- **Date:** 2026-11-27 (agreed)
- **Decision:** hooks run with `async: true`, except `SessionEnd`. The hook exits 150 ms after
  process start; the POST gets about 60 ms. Events older than a session's newest one do not change
  its activity state but still reach the emotion engine.
- **Why:** Mochi only observes, so Claude Code never needs to wait for it.
- **Cost:** events can arrive out of order; `claude -p` may cancel the last ones.

### D7 — Plugin is verified from a source checkout; fresh-user install belongs to release
- **Date:** 2026-11-27 (agreed)
- **Decision:** Phase 4 is tested with `npm link` and `claude --plugin-dir`. The "new user" test
  moves to Phase 7. The app records how to launch itself in `launch.json`.
- **Why:** the plugin does not contain the Electron app, and the installer arrives in Phase 7.

### D8 — Windows, macOS and Linux
- **Date:** 2026-11-27 (user request)
- **Decision:** all three are targets from v1. Linux runs through X11 / XWayland and uses window
  shapes for click-through.
- **Why:** Wayland forbids apps from positioning themselves or staying on top, and Electron cannot
  forward mouse moves through a click-through window on Linux.

### D9 — Plugin ships its own CLI
- **Date:** 2026-11-27
- **Decision:** the build also writes `plugin/dist/cli.js`, used by `/mochi:pet`.
- **Why:** installed plugins cannot assume a global `mochi` command.

### D10 — Node.js 22.12 or newer to build
- **Date:** 2026-11-27 (made during the autonomous build; revisit if unwanted)
- **Decision:** raise the build requirement from Node 20 to 22.12. The hook and CLI bundles
  still target Node 18.
- **Why:** Electron 45 requires Node 22.12, and Vitest 5 does not support Node 20.

### D11 — Longer deadline for background hooks (replaces the single deadline in D6)
- **Date:** 2026-11-27 (agreed)
- **Decision:** async hooks give up 2 s after process start (POST up to 1.5 s). `SessionEnd`, the
  only hook Claude Code waits for, keeps 150 ms. The rest of D6 stands.
- **Why:** a live session lost 2 of 10 events. Replaying real payloads under heavy CPU load
  delivered 0/60 at 150 ms and 60/60 at 2 s. Node's startup alone can exceed 150 ms.
- **Cost:** if the app crashed and left `daemon.json` behind, a hook process can linger up to 2 s.
  `SessionEnd` can still be lost on a busy machine; the session then times out on its own.

### D12 — Delight features drawn and synthesized at run time
- **Date:** 2026-11-28 (user asked for creative features)
- **Decision:** accessories are pixel blocks placed on a head found in each frame; effects are
  small canvas particles; sounds are oscillator tunes. No new assets or dependencies.
- **Why:** works with every pet pack, including hatched ones, and stays original.
- **Rules:** earned items are never removed; effects off in focus mode and reduced motion; sounds
  off by default and in quiet mode; the particle loop stops when nothing is in the air.
