# Mochi 🍡 — a companion with feelings for Claude Code

Mochi is a small animated pet that floats on your desktop while you work with Claude Code.

- **Functional:** see at a glance whether each session is *thinking*, *working*, *waiting for
  you*, *done* or *hit an error*, with the tool name, a todo ring and a panel for every session.
- **Emotional:** moods, a personality and a growing bond. It celebrates passing tests, worries
  about failing builds, is proud of commits and naps when you take a break. It never guilt-trips.
- **Private:** everything stays on your machine. Prompts and code are never sent or stored.
- **Six original pets** (mochi, bolt, sprout, pebble, nimbus, ember), and you can hatch your own.

> Status: runs on Windows, including a short live Claude Code session. Linux is tested without a
> window and macOS is untested. See `docs/ROADMAP.md`.

## How it works

```
Claude Code ──hooks──▶ hook client ──127.0.0.1 + token──▶ Mochi app
                       (signals only)                      state machine → emotions → overlay
```

## Quick start

You need Node.js 22.12 or newer. Get the code with
`git clone https://github.com/Idk507/mochi`, then in the project folder:

```
npm install
npx install-electron
npm run build
npm start
```

`npx install-electron` downloads the Electron runtime (Electron no longer does this during
`npm install`). For development with hot reload use `npm run dev`.

Then connect Claude Code, either for one session:

```
claude --plugin-dir ./plugin
```

or permanently:

```
claude plugin marketplace add .
claude plugin install mochi@mochi-pet
```

More in [plugin/README.md](plugin/README.md). To try the pet without Claude Code, start it and run
`npm run hook:simulate`.

## In Claude Code

| Command | What it does |
|---|---|
| `/mochi:pet` | Wake Mochi or tuck it away |
| `/mochi:pet status` | Mood, bond level and active sessions |
| `/mochi:pet switch <id>` | Change pet |
| `/mochi:pet quiet` / `focus` | Fewer speech bubbles |
| `/mochi:pet timer 25` | Start a focus timer (`timer off` stops it) |
| `/mochi:pet wear party-hat` | Dress the pet (`auto` or `none` too) |
| `/mochi:hatch-pet <description>` | Create a new custom pet |

## Using the pet

- Click for a happy hop and the session panel; double-click to pet it; drag it anywhere.
- Tray menu or panel: quiet and focus modes, size, opacity, notifications, pet switcher.
- Terminal: `npm link` once, then `mochi status`, `mochi doctor`, `mochi help`.

## Changing the pet

- **Panel:** click the pet, scroll to **Pets** and pick one.
- **Tray menu:** choose from the pet submenu.
- **Terminal:** `node plugin/dist/cli.js switch bolt` (or `mochi switch bolt` after `npm link`).
- **Claude Code:** `/mochi:pet switch bolt`.
- **Your own:** `/mochi:hatch-pet a sleepy cloud who likes Rust` makes a new pet in
  `.mochi/pets` in your home folder. See `docs/PET_PACK_SPEC.md` to draw one by hand.

Built in: `mochi`, `bolt`, `sprout`, `pebble`, `nimbus`, `ember`.

## Delights

- **Wardrobe:** headphones and a beanie from day one. Earn the rest: flower (buddies), party hat
  (first commit), comeback halo (turn three failures green), wizard hat (100 passing test runs),
  tiny crown (best friends). Nothing earned is ever taken away. `auto` wears a beanie from
  December to February and headphones during a focus timer.
- **Focus timer:** a countdown beside the pet, which keeps small talk quiet and cheers at the end.
- **Effects:** confetti for commits and finished timers, hearts when petted, sparkles for a
  recovery, a little rain cloud after repeated failures. Off in focus mode and reduced motion.
- **Sounds:** optional synthesized chirps for "needs you", "done" and the timer. Off by default;
  turn on in the panel or with `mochi set sounds=on`.

## Privacy

The hook sends only derived signals to the app on `127.0.0.1`: event type, session id, project
folder name, tool name, command category, pass or fail, exit code, file extension, counts and task
ids. Prompts, commands, file paths, file contents, output and task titles never leave the hook.
No cloud, accounts or telemetry.

## Platform notes

| OS | Notes |
|---|---|
| Windows | Primary target |
| macOS | Untested. The installer is unsigned and not notarised |
| Linux | Runs through X11 or XWayland. Some desktops show no tray icon |
| WSL, remote machines, containers | Hooks there cannot reach the app on your desktop |

## Development

```
npm run typecheck
npm run lint
npm test
npm run coverage
npm run dist
```

## License

MIT
