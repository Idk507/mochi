# Mochi privacy policy

Last updated: 29 November 2026. This covers the Mochi plugin and the Mochi desktop app.

**In short:** Mochi runs on your computer. Its developers run no server and receive no data.

## What the plugin reads

Claude Code passes each hook event to the plugin. An event can contain your prompt, a command, a
file path or a tool's output. The hook reads it in memory and keeps only: event type, session id,
subagent id, project folder name (not the path), tool name, command category, test or build pass
or fail, exit code, file extension, prompt length as a number, task counts and task ids.

With OpenAI's Codex the same rules apply. The hook does not open the session transcript whose
location Codex passes to it.

## Where it goes

Those signals go to the Mochi app on `127.0.0.1` (your own computer), protected by a local token.
If the app is not running, they are dropped. Neither the plugin nor the app sends them anywhere
else. There are no accounts, analytics or telemetry.

## What is stored on your computer, and for how long

Everything is in the `.mochi` folder in your home folder.

| Data | Where | How long |
|---|---|---|
| Event type, tool name and project folder name; commands run from the CLI | `logs/` | Rotating, at most three files of about 1 MB each |
| Pet settings (including a name you choose), mood, bond, streaks, counters, project folder names and tool names already seen, recent speech lines | `state.json` | Until you delete it |
| Pets you create | `pets/` | Until you delete them |
| Port, local token and how to start the app | `daemon.json`, `launch.json`, `autostart.stamp` | Replaced while the app is used |

Delete the `.mochi` folder to erase all of it. Removing the plugin stops new signals.

## The desktop app's chat

The app has an optional chat. What you type there is passed to your own copy of Claude Code, which
handles it under your agreement with Anthropic and keeps its own session history. Mochi holds the
conversation in memory only and never logs or saves it. To open a session from the chat, the app
matches folder and file names in Claude Code's project list without reading transcripts.

## Installing

The install scripts you run yourself download the source from GitHub, packages from the npm
registry and the Electron runtime. Those services apply their own privacy policies.

## Contact

Open an issue at <https://github.com/Idk507/mochi/issues>. Do not post private data there.
Changes to this policy are recorded in the repository history.
