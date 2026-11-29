# Mochi 🍡 — a desktop companion and assistant for Claude Code

Mochi is a small animated pet that floats on your desktop. It shows what Claude Code is doing,
reacts with feelings to how the work is going, and opens a chat beside itself so you can ask
your own Claude Code to do things.

- [What you need](#what-you-need)
- [Step 1: install](#step-1-install)
- [Step 2: connect Claude](#step-2-connect-claude)
- [Using it with Codex](#using-it-with-codex)
- [Step 3: meet your pet](#step-3-meet-your-pet)
- [Step 4: chat with Claude](#step-4-chat-with-claude)
- [Step 5: make it yours](#step-5-make-it-yours)
- [Commands](#commands) · [Update and uninstall](#update-and-uninstall) ·
  [Troubleshooting](#troubleshooting) · [Privacy](#privacy) · [Platform status](#platform-status)

## What you need

| Need | Notes |
|---|---|
| [Git](https://git-scm.com) | To download Mochi |
| [Node.js](https://nodejs.org) 22.12 or newer | Check with `node --version` |
| Claude Code, signed in to your account | The Claude desktop app includes it, or [install it](https://code.claude.com/docs/en/setup) |

## Step 1: install

**Windows** (PowerShell):

```powershell
irm https://raw.githubusercontent.com/Idk507/mochi/main/install.ps1 -OutFile install.ps1
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

**macOS or Linux:**

```bash
curl -fsSLO https://raw.githubusercontent.com/Idk507/mochi/main/install.sh
sh install.sh
```

Read a script before running it. It installs into a `Mochi` folder in your home folder, builds
the app and starts it.

<details>
<summary>Install by hand instead</summary>

```bash
git clone https://github.com/Idk507/mochi Mochi
cd Mochi
npm install
npx install-electron
npm run build
node plugin/dist/cli.js start
```

`npx install-electron` downloads the Electron runtime that draws the window.
</details>

## Step 2: connect Claude

The first time Mochi starts, the chat opens by itself with a checklist. Open it any time with the
speech icon beside the pet.

1. **Claude Code found.** If not, press *How to install Claude Code*, install it, then *Check
   again*.
2. **Signed in.** If not, press *Copy sign-in command*, paste it into a terminal and finish
   signing in yourself. Mochi never sees your password or keys.
3. **Connect the pet.** Press this button once. It installs the Mochi plugin so the pet can follow
   your Claude Code sessions. Start a new session afterwards.
4. **Choose a folder** (top of the chat). Claude works only from there. Confirm that you trust it:
   its own Claude settings and hooks will apply.
5. Optional: tick **Start Mochi when I sign in to this computer**.

Prefer the terminal? From the Mochi folder:

```bash
claude plugin marketplace add .
claude plugin install mochi@mochi-pet
```

On Windows, if `claude` is not found, use the copy inside the desktop app:

```powershell
$claude = (Get-ChildItem "$env:APPDATA\Claude\claude-code" -Recurse -Depth 2 -Filter claude.exe | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
& $claude plugin marketplace add .
& $claude plugin install mochi@mochi-pet
```

## Using it with Codex

The pet can follow Codex sessions too. You need a recent Codex with plugin support (tried with
0.171 on Windows). Install the desktop app (Step 1), then in a terminal:

```bash
codex plugin marketplace add Idk507/mochi
codex plugin add mochi@mochi-pet
```

Codex runs a plugin's hooks only after you review and trust them: run `/hooks` in Codex, or open
**Settings > Hooks** in the desktop app. Then start a new session. An update to Mochi asks for
trust again.

What differs from Claude Code:

- **No pass or fail for commands.** Codex does not tell hooks how a command ended, so the pet
  shows tests running but neither celebrates nor worries, and ignores commits and pushes.
- A task you interrupt shows as busy until the pet's timeout.
- One-off `codex exec` runs can end before the final "done" reaches the pet.
- The chat beside the pet still uses Claude Code, and `/mochi:pet` is replaced by asking Codex,
  for example "start a Mochi focus timer".

Mochi is not in OpenAI's public plugin directory, which does not accept plugins with hooks.

## Step 3: meet your pet

Use Claude Code as usual and watch Mochi.

| What is happening | What Mochi shows |
|---|---|
| Claude is thinking | Thinking pose and status line |
| Claude is working | "Running tests", "Editing .ts", "Searching the code" |
| Claude needs permission or input | Waves and says it needs you |
| Tests pass, a commit | Cheers, confetti |
| A failure | Looks worried, kindly |
| A turn finishes | A summary such as "Done in 2m: 3 edits, tests passed" |
| Something runs a long time | One short check-in |
| Nothing for a while | Naps |

**Mouse**

| Action | Result |
|---|---|
| Click the pet | Happy hop and the session panel (sessions, bond, settings) |
| Double-click | Pet it |
| Drag | Move it anywhere; it remembers the spot |
| Click the speech icon | Open or tuck away the chat |

**Hiding and bringing back.** *Minimise* shrinks the pet to a small round button; click that
button to bring Mochi back. **Ctrl+Shift+H** (**Cmd+Shift+H** on macOS) and the tray menu do the
same. *Quit* in the tray closes the app.

## Step 4: chat with Claude

Open it with the speech icon, **Ctrl/Cmd+Shift+M**, the tray, or `mochi chat`. The chat sits
beside the pet and follows it.

**Header buttons**

| Button | What it does |
|---|---|
| Speaker | Read replies aloud with your computer's voice |
| Arrow | Open a Claude Code session in the Claude desktop app |
| Pin | Pop the chat out into a free window, or attach it again |
| `+` | New conversation |
| `–` | Tuck the chat away (also **Esc**) |

**The arrow** opens, using Claude Code's own `--desktop` hand-off:

- *This conversation*: continues your chat in the desktop app.
- *A session the pet is following*, listed by project name.
- *New session in your chosen folder*.

If there is more than one, a short menu asks which. A terminal window appears for a moment; it
stays open only if something goes wrong. This needs a Claude subscription sign-in on macOS or
64-bit Windows with Claude Code 2.1.285 or newer. Elsewhere Mochi copies the matching terminal
command for you to paste.

**Asking for work**

1. Type a request, or press a tile such as *What changed?* or *Run tests*.
2. Pick **Ask first** (you approve changes) or **Plan** (look and propose, change nothing), and a
   model. **Haiku** uses the least of your allowance.
3. When Claude wants to run a command or change a file, read it and choose **Allow once** or
   **Deny**. No answer within about two minutes means deny.
4. Watch the step cards and the reply as it is written. **Stop** ends a turn.

Each message to Claude uses your own Claude usage; the reply shows the cost Claude Code reports.
Things your own Claude settings already allow run without asking. Conversations are not saved.

**Free, answered by Mochi itself** (nothing is sent to Claude):

```
status            timer 25          stop timer
wear beanie       switch to bolt    quiet on
focus on          hide              help
hi                thanks            ugh, stuck
```

For voice typing use your system's dictation (**Win+H** on Windows).

## Step 5: make it yours

- **Pets:** `mochi`, `bolt`, `sprout`, `pebble`, `nimbus`, `ember`. Pick one in the panel or tray,
  or type `switch to sprout` in the chat. The chat takes the pet's colour.
- **Wardrobe:** headphones and beanie from the start. Earn the flower (buddies), party hat (first
  commit), comeback halo (turn three failures green), wizard hat (100 passing test runs) and crown
  (best friends). Nothing earned is taken away.
- **Focus timer:** `timer 25`. Mochi puts on headphones, stays quiet and cheers at the end.
- **Quiet mode** silences bubbles; **focus mode** keeps only "needs you" and "done".
- **Effects and sounds:** switch them in the panel. Sounds are off by default.
- **Also in the panel or tray:** size, opacity, desktop notifications.
- **Your own pet:** in Claude Code, `/mochi:hatch-pet a sleepy cloud who likes Rust`. Packs are
  described in [docs/PET_PACK_SPEC.md](docs/PET_PACK_SPEC.md).

## Commands

**Inside Claude Code**

| Command | What it does |
|---|---|
| `/mochi:pet` or `/mochi:pet status` | Mood, bond and sessions |
| `/mochi:pet switch <id>` | Change pet |
| `/mochi:pet quiet` / `focus` | Fewer bubbles |
| `/mochi:pet timer 25` / `timer off` | Focus timer |
| `/mochi:pet wear <item>` | Dress the pet (`auto` or `none` too) |
| `/mochi:pet wake` / `tuck` | Bring back or minimise |
| `/mochi:hatch-pet <description>` | Make a new pet |

**In a terminal**, from the Mochi folder. Run `npm link` once to type just `mochi`.

```bash
node plugin/dist/cli.js start            # open Mochi
node plugin/dist/cli.js stop             # close it
node plugin/dist/cli.js chat             # open the chat
node plugin/dist/cli.js status           # what the pet sees
node plugin/dist/cli.js doctor           # check the setup
node plugin/dist/cli.js wake             # bring a minimised pet back
node plugin/dist/cli.js set anchor=top-left
node plugin/dist/cli.js set sounds=on
node plugin/dist/cli.js help             # everything else
```

To try the pet without Claude Code, start it and run `npm run hook:simulate`. For a one-line pet
in Claude Code's status line, see [plugin/README.md](plugin/README.md).

## Update and uninstall

**Update:** run the install script again. By hand:

```bash
node plugin/dist/cli.js stop
git pull
npm install
npm run build
node plugin/dist/cli.js start
```

**Uninstall**

1. Untick *Start Mochi when I sign in*.
2. `node plugin/dist/cli.js stop`
3. `claude plugin marketplace remove mochi-pet`
4. Delete the `Mochi` folder, and the `.mochi` folder in your home folder (your pet's memory).

## Troubleshooting

| Problem | Try |
|---|---|
| I cannot see the pet | Look for the small round button, press **Ctrl/Cmd+Shift+H**, or run `wake` |
| Nothing is on screen at all | `node plugin/dist/cli.js start` |
| The pet ignores my sessions | Press *Connect the pet*, start a **new** session, check `/plugin` shows `mochi` enabled |
| It follows an old copy | `claude plugin marketplace remove mochi-pet`, then connect again |
| Chat says Claude Code was not found | Install it, or set `MOCHI_CLAUDE` to the full path of `claude` |
| Chat says not signed in | Run the copied sign-in command, then *Check again* |
| Every request is denied | Check that `node` works in a new terminal; approvals need it |
| The arrow does nothing useful | Update Claude Code; it needs 2.1.285 or newer |
| Anything else | `node plugin/dist/cli.js doctor`, and see `.mochi/logs/mochi.log` |

## Privacy

- The hook sends only derived signals to the app on `127.0.0.1`: event type, session and subagent
  ids, project folder name, tool name, command category, pass or fail, exit code, file extension,
  prompt length as a number, counts and task ids. Prompts, commands, paths, file contents, output
  and task titles never leave the hook. Full policy: [plugin/PRIVACY.md](plugin/PRIVACY.md).
- The chat is the one exception: what you type there goes to your own Claude Code. It is kept in
  memory only, never logged or saved by Mochi. Claude Code keeps its own session history as usual.
- To open a followed session, Mochi matches folder names under Claude Code's project list. It does
  not read transcripts.
- No Mochi cloud, accounts or telemetry.

## Platform status

| OS | Status |
|---|---|
| Windows | Main target; window, pet and chat window checked |
| macOS | Typecheck, tests and build pass in CI; windows never run |
| Linux | Same as macOS. Runs through X11 or XWayland; some desktops show no tray |
| WSL, remote machines, containers | Hooks there cannot reach the app on your desktop |

Installer builds are unsigned and have not been published. claude.ai chat and Cowork cannot be
controlled from Mochi.

## How it works

```
Claude Code ──hooks──▶ hook client ──127.0.0.1 + token──▶ Mochi app ──▶ pet and chat
     ▲                  (signals only)                        │
     └──────────── chat: your own Claude Code ◀───────────────┘
```

Design notes live in [docs/](docs/).

## Development

```bash
npm run dev          # run with hot reload
npm run typecheck
npm run lint
npm test
npm run coverage
npm run dist         # build an installer for this system
```

If you plan to offer Mochi to others as a product, read
[Anthropic's terms for running Claude Code](https://code.claude.com/docs/en/legal-and-compliance).

## License

MIT. Mochi is an independent project, not affiliated with or endorsed by Anthropic.
