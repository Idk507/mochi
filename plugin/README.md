# Mochi

Mochi is a small animated pet that floats on your desktop and shows what your Claude Code
sessions are doing: thinking, working, waiting for your answer, finished or stuck. It reacts to
passing and failing tests, keeps a focus timer, and grows a bond with you. It never nags and never
guilt-trips.

This plugin is the link between Claude Code and the pet. It is made for **Claude Code on your own
computer** (Windows, macOS or Linux). It is an independent open source project, not affiliated
with or endorsed by Anthropic.

## You need the desktop app

The plugin only sends status signals. The pet itself is a separate desktop app from
[the same repository](https://github.com/Idk507/mochi). Without the app, nothing appears on
screen. You also need Node.js 22.12 or newer and Git.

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

Read a script before running it. It puts the project in a `Mochi` folder in your home folder,
downloads its packages and the Electron runtime, builds the app and starts it. The plugin itself
downloads nothing. Then start a new Claude Code session.

Windows has been tried on a real desktop. On macOS and Linux the code builds and its tests pass,
but the windows have not been tried yet.

## Examples

| Type or do this | What happens |
|---|---|
| Ask Claude to run your tests | The pet works along, then celebrates a pass or looks worried about a failure |
| Leave a permission prompt open | The pet waves to say a session needs you |
| `/mochi:pet status` | Shows the pet's mood, bond and the sessions it follows |
| `/mochi:pet timer 25` | Starts a 25 minute focus timer |
| `/mochi:pet switch bolt` | Changes to another pet |
| `/mochi:hatch-pet a sleepy teal axolotl` | Claude designs and draws a new pet of your own |

All `/mochi:pet` commands:
`status`, `switch <id>`, `quiet`, `focus`, `timer [minutes|off]`, `wear <item>`, `wake`, `tuck`.

## What this plugin runs

| Part | When | What it does |
|---|---|---|
| `dist/hook.js` | On `SessionStart`, `SessionEnd`, `UserPromptSubmit`, `PreToolUse`, `PermissionRequest`, `PostToolUse`, `PostToolUseFailure`, `Notification`, `Stop`, `StopFailure`, `SubagentStop`, `PreCompact`, `TaskCreated` and `TaskCompleted` | Reads the event, reduces it to the signals listed under Privacy, and posts them to the app on `127.0.0.1` |
| `dist/cli.js` | When you type `/mochi:pet`, and at the end of `/mochi:hatch-pet` | Talks to the app on `127.0.0.1`; can start or stop it; checks pet files |
| `skills/hatch-pet/lib` | When you type `/mochi:hatch-pet` | Claude writes a short script that uses this library to draw pixel art into `.mochi/pets` in your home folder |

- **The hook never decides anything.** It prints nothing and always exits 0, so it cannot approve,
  deny or change what Claude does. It runs in the background, except at `SessionEnd`, where Claude
  Code waits at most 150 ms. Background hooks give up after 2 s.
- **It can start the app.** If the app is not running, a hook opens it, using the command the app
  saved in `.mochi/launch.json` the last time it ran. Quitting from the tray pauses this. To turn
  it off for good, untick *Start with Claude Code* in the tray menu, or run
  `node <Mochi folder>/plugin/dist/cli.js set autoStart=false` in a terminal.
- **Files it touches.** The hook reads `daemon.json` and `launch.json` in `.mochi` and writes one
  timestamp file, `autostart.stamp`, so the app is not started twice. The `doctor` check writes a
  test file in `.mochi` and removes it.
- **Readable code.** `dist/hook.js` and `dist/cli.js` are not minified. They are generated from
  [`src/`](https://github.com/Idk507/mochi/tree/main/src) with esbuild by `npm run build:bridge`.

The desktop app has its own features, including an optional chat that runs your own Claude Code
and a setup button that installs this plugin. Those are described in the
[main guide](https://github.com/Idk507/mochi#readme).

## Privacy

The hook receives each event from Claude Code, including your prompt or a tool's input, and keeps
only these: event type, session id, subagent id, project folder name (not the path), tool name,
command category, test or build pass or fail, exit code, file extension, prompt length as a
number, task counts and task ids. They go to `127.0.0.1` with a local token and nowhere else.
Prompt text, commands, file paths, file contents, output and task titles are never sent or saved.

No account, cloud service or telemetry. Details: [PRIVACY.md](PRIVACY.md).

## Optional: status line pet

Add this to your Claude Code settings, with the absolute path of your Mochi folder:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node \"C:/path/to/Mochi/plugin/dist/cli.js\" statusline"
  }
}
```

## Troubleshooting and support

| Problem | Try |
|---|---|
| The pet ignores a session | Start a **new** session, then check `/plugin` shows `mochi` enabled |
| "Mochi is not running" | Start the app, or run `node <Mochi folder>/plugin/dist/cli.js start` |
| Anything else | `node <Mochi folder>/plugin/dist/cli.js doctor`; `claude --debug` shows whether hooks run |

Report problems, including security problems that are safe to share publicly, at
[GitHub issues](https://github.com/Idk507/mochi/issues).

## Codex files

`.codex-plugin/`, `hooks/codex.json` and `codex-skills/` are read only by OpenAI's Codex, so the
same pet can follow it. Claude Code does not load them. See the
[main guide](https://github.com/Idk507/mochi#using-it-with-codex).

## Install from a source checkout

For development, run from the project folder:

```bash
claude --plugin-dir ./plugin
```

or add the local marketplace:

```bash
claude plugin marketplace add .
claude plugin install mochi@mochi-pet
```

To remove it: `claude plugin marketplace remove mochi-pet`.

## License

MIT, see [LICENSE](LICENSE). Bundled third-party code is listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
