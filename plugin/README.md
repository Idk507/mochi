# Mochi plugin for Claude Code

Hooks that tell the Mochi desktop pet what your sessions are doing, plus the `/mochi:pet` command.

## Before you start

- Node.js on your `PATH` (`node --version`). 22.12 or newer is needed to build the app.
- Build everything from the Mochi project folder:

```
npm install
npx install-electron
npm run build
npm start
```

Running the app once records how to start it again (`launch.json` in `~/.mochi`, or
`%USERPROFILE%\.mochi`), so the hooks and `mochi start` can open it for you.

The plugin needs `plugin/dist/hook.js` and `plugin/dist/cli.js`. `npm run build:bridge` creates both.

## Install

Run these from the Mochi project folder. Quote the path if it contains spaces.

### Option A: try it for one session

```
claude --plugin-dir ./plugin
```

### Option B: install from the local marketplace

```
claude plugin marketplace add .
claude plugin install mochi@mochi-pet
```

Inside a session the same steps are `/plugin marketplace add <project folder>` and
`/plugin install mochi@mochi-pet`. Start a new session (or run `/reload-plugins`) afterwards.

To remove it: `claude plugin marketplace remove mochi-pet`.

### Option C: hooks in settings.json, without the plugin

Use this **instead of** the plugin, never together with it (every event would be sent twice).
Add the following to `.claude/settings.json` in a project, or to your user settings, and replace
`C:/path/to/mochi` with the absolute path of the project folder (forward slashes work on Windows).
`args` starts `node` directly, so spaces in the path need no extra quoting.

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "SessionEnd": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"] }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "PreToolUse": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "PermissionRequest": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "PostToolUse": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "PostToolUseFailure": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "Notification": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "StopFailure": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "SubagentStop": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "PreCompact": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "TaskCreated": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }],
    "TaskCompleted": [{ "hooks": [{ "type": "command", "command": "node", "args": ["C:/path/to/mochi/plugin/dist/hook.js"], "async": true }] }]
  }
}
```

## Commands

`/mochi:pet [status|switch <id>|quiet|focus|timer|wear <item>|wake|tuck]` (plugin skills are
namespaced).

The same CLI works in a terminal: `node plugin/dist/cli.js help`, or `mochi help` after `npm link`.

## Optional: status line pet

Add to your Claude Code settings, with your own absolute path:

```json
{
  "statusLine": {
    "type": "command",
    "command": "node \"C:/path/to/mochi/plugin/dist/cli.js\" statusline"
  }
}
```

## Privacy

The hook sends only derived signals to `127.0.0.1`: event type, session id, project folder name,
tool name, command category, test or build pass/fail, exit code, file extension, counts and task
ids. Prompts, commands, file paths, file contents, output and task titles are never sent.

## Behaviour to know about

- The hook prints nothing and always exits 0. Claude Code does not wait for it, except at
  `SessionEnd`, where it gives up after 150 ms. Background hooks give up after 2 s. If the pet is
  not running, events are dropped.
- With auto-start on, a hook opens the app when it is not running. `mochi stop` or Quit in the
  tray pauses this until you start Mochi again. Turn it off for good with
  `mochi set autoStart=false`.
- Hooks run in the background (`async`), except `SessionEnd`.

## Troubleshooting

```
node plugin/dist/cli.js doctor
npm run hook:simulate
```

`claude --debug` shows whether the hooks run.
