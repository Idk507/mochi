---
name: mochi-pet
description: Control the Mochi desktop pet when the user asks to - show its status, switch pets, toggle quiet or focus mode, run a focus timer, dress it, wake it or tuck it away.
---

# Mochi pet control

Use this only when the user asks for something to do with the Mochi pet.

The command line tool is `dist/cli.js` in this plugin's folder, which is two folders above the
folder holding this file. Run exactly one command, with that absolute path in quotes:

```
node "<plugin folder>/dist/cli.js" <subcommand>
```

| The user wants | `<subcommand>` |
| --- | --- |
| the pet's status | `status` |
| another pet | `switch <id>` |
| quiet mode | `quiet`, `quiet on` or `quiet off` |
| focus mode | `focus`, `focus on` or `focus off` |
| a focus timer | `timer`, `timer <minutes>` or `timer off` |
| an accessory | `wear <item>`, `wear auto` or `wear none` |
| the pet shown | `wake` |
| the pet hidden | `tuck` |

Rules:

- Only use a subcommand from the table. If the request does not match, show what the table offers
  instead of running anything.
- `<minutes>` must be digits only, and `<item>` one of `headphones`, `beanie`, `flower`,
  `party-hat`, `halo`, `wizard-hat`, `crown`, `auto` or `none`.
- A pet `<id>` may contain only lowercase letters, digits and `-`. Refuse anything else, and
  never append other text to the command line.
- If the output says Mochi is not running, run the same tool with `start` once, then repeat the
  command. If `start` fails, show its message and stop.
- Reply with the command's output, briefly. Do not investigate or change any files.
