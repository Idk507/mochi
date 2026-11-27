---
name: pet
description: Control the Mochi desktop pet - show its status, switch pets, toggle quiet or focus mode, run a focus timer, dress it, wake it or tuck it away.
argument-hint: "[status|switch <id>|quiet|focus|timer [minutes|off]|wear <item>|wake|tuck]"
disable-model-invocation: true
---

# Mochi pet control

The user typed: `$ARGUMENTS`

Run exactly one command with the shell tool (Bash or PowerShell; the line is the same in both):

```
node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" <subcommand>
```

| The user typed | `<subcommand>` |
| --- | --- |
| nothing, or `status` | `status` |
| `switch <id>` | `switch <id>` |
| `quiet`, `quiet on`, `quiet off` | the same words |
| `focus`, `focus on`, `focus off` | the same words |
| `timer`, `timer <minutes>`, `timer off` | the same words |
| `wear <item>`, `wear auto`, `wear none` | the same words |
| `wake` | `wake` |
| `tuck` | `tuck` |

Rules:

- Only use a subcommand from the table. If the request does not match, show the table's left
  column to the user instead of running anything.
- `<minutes>` must be digits only, and `<item>` one of `headphones`, `beanie`, `flower`,
  `party-hat`, `halo`, `wizard-hat`, `crown`, `auto` or `none`.
- A pet `<id>` may contain only lowercase letters, digits and `-`. Refuse anything else, and
  never append other text to the command line.
- If the output says Mochi is not running, run `node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" start`
  once, then repeat the command. If `start` fails, show its message and stop.
- Reply with the command's output, briefly. Do not investigate or change any files.
