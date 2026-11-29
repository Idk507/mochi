# Submitting the plugin to Anthropic's directory

Checked against these pages on 2026-11-29. Read them again if some time has passed:
[publish](https://claude.com/docs/directory/publish),
[submit a plugin](https://claude.com/docs/plugins/submit),
[pre-submission checklist](https://claude.com/docs/plugins/pre-submission-checklist),
[directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy),
[directory terms](https://support.claude.com/en/articles/13145338-anthropic-software-directory-terms).

## Before you start

- A paid Claude plan (Pro, Max, Team or Enterprise).
- GitHub connected on claude.ai with an account that can push to `Idk507/mochi`.
- The latest changes pushed to `main`.
- `claude plugin validate ./plugin --strict` passes.

## The form

Open <https://claude.ai/directory/manage>, choose **Submit new**, then **Plugin bundle**.

| Step | Field | Enter |
|---|---|---|
| Source | Repository | `Idk507/mochi` |
| Source | Plugin path | `plugin` |
| Source | Branch or tag | leave empty (default branch) |
| Source | | Press **Validate** |
| Listing details | name, description | read from the plugin; check them |
| Data handling | Reads or stores personal data? | Yes, only on the user's computer: see `plugin/PRIVACY.md` |
| Data handling | Sends data to other services? | No. Signals go to `127.0.0.1` only |
| Data handling | How long is it kept? | Logs rotate (at most about 3 MB). Other state stays until the user deletes `.mochi`. The developer receives nothing |
| Data handling | Intended for people under 18? | No |
| Compliance | Contact email | your choice; Anthropic uses it to reach you |
| Compliance | Four acknowledgements | read each one yourself before ticking |
| Review and submit | Auto-publish | your choice |
| Review and submit | New versions | GitHub push webhook (set up afterwards under Settings > Updates) |

## Notes for a reviewer

Use these if the form or a review asks.

> Mochi is a desktop pet that shows Claude Code session status. The plugin's hook (Node, readable
> esbuild output of `src/hook`) reduces each event to derived signals and posts them to
> `127.0.0.1` with a local token. It prints nothing, so it cannot affect permission decisions. If
> the desktop app is not running, the hook can start it with the command the app recorded locally;
> users can turn this off. The app is installed separately from the same repository. The
> hatch-pet skill draws pixel art with a local script; it uses no image generation model.

## What may hold or stop the review

| Point | Why | If it happens |
|---|---|---|
| Hooks run a JavaScript file | The validator reads only shell scripts, so a reviewer checks it | Expected; wait for the review |
| Hook can start the desktop app | It runs a program outside the plugin folder (disclosed in the README) | Make auto-start off by default |
| `hatch-pet` draws images | The policy restricts AI image generation; it is unclear whether scripted pixel art counts | Ask directory@anthropic.com, or remove the skill |
| Name `mochi` | Names must be unique, including look-alikes | Choose another name; the commands change with it |
| "Couldn't validate that repository" | Possibly the line-ending rule in `.gitattributes` | Remove `eol=lf` and keep line endings stable another way |

## Terms you accept by submitting

The Software Directory Terms include: you hold the rights to what you submit; you **indemnify
Anthropic** against claims about it; you grant Anthropic a royalty-free worldwide licence to show
its description, name and branding; Anthropic may test, refuse or remove it at any time and may
change the terms; you must maintain it and handle vulnerability reports.

The desktop app's chat runs the user's own Claude Code. Before offering Mochi widely, read
[Anthropic's terms for running Claude Code](https://code.claude.com/docs/en/legal-and-compliance).

## After submitting

Limit: 10 submissions per organization in 24 hours. Only **Published** plugins can be installed.
Raise `version` in `plugin.json` for every release. Questions and appeals: directory@anthropic.com.
