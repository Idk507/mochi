# Emotion Engine — Mochi

The goal is a pet that feels **alive and consistent**, not random. Emotions come from what
actually happens in the coding session, shaped by the pet's personality and its bond with you.
All of this lives in `src/core/` and is pure + unit-tested. The host talks to it only through
`src/core/brain.ts`.

| File | Job |
|---|---|
| `brain.ts` | Public API: create, apply event / interaction, tick, view, dismiss, persist |
| `apply-event.ts`, `apply-interaction.ts`, `brain-state.ts` | Orchestration and passing time |
| `activity/` | Per-session state machine, timeouts, todo counts, aggregate |
| `emotion/` | Outcomes, stimuli, personality, decay, pulses, label |
| `bond.ts`, `progress.ts`, `milestones.ts` | Bond, streak, stats, milestones |
| `occasions.ts`, `speech.ts`, `voice.ts` | What to say, and whether to say it |
| `view.ts`, `effects.ts` | `PetViewState` and notifications |
| `tuning.ts` | Brain-only constants (shared ones are in `config.ts`) |

## 1. State

The persisted part is `PersistedBrain` (`persisted.ts`): mood, bond and today's bond counters,
streak, milestones, stats, today's recap counters, the days of the last greeting and late-night
line, seen projects and tools, test failure memory, and recent line templates. Sessions, pulses
and the current bubble are not persisted.

```ts
type Mood = {
  valence: number;   // -1 (sad/worried) .. +1 (happy)
  energy: number;    //  0 (sleepy)      ..  1 (excited)
};

type Personality = {   // 0..1 each, from pet.json
  cheer: number;       // raises valence baseline, softens negative stimuli
  energy: number;      // raises energy baseline, faster to excite
  chattiness: number;  // more speech bubbles
  curiosity: number;   // reacts more to new tools / new projects
};
```

Baseline mood (where an awake pet settles):

- valence = `0.1 + 0.3 × cheer`, plus `0.05` on local weekends.
- energy = `0.3 + 0.4 × energy`, minus `0.1` between local midnight and 06:00.

## 2. Discrete emotions (each maps to an animation)

| Emotion | When | Animation |
|---|---|---|
| `content` | default | idle + blink |
| `focused` | a session is working | work |
| `curious` | a session is thinking | think |
| `excited` | session start | bounce |
| `happy` | positive stimulus | happy hop |
| `proud` | commit / push / all todos done | celebrate |
| `relieved` | pass after a previous fail | happy + sigh |
| `worried` | test/build fail, error | worried |
| `sad` | repeated failures (3+ in 10 min) | sad (soft, short) |
| `alert` | needs input | wave |
| `sleepy` | idle ≥ 15 min or energy < 0.15 | sleep |
| `startled` | dragged, dangerous command, woken | startled |
| `loved` | petted (double-click) | heart |

**Pulses** (timed, `PULSE_MS`): startled, loved, relieved, happy, proud, worried, sad, excited.
**Derived** (never pulses): curious, focused, content, sleepy, alert.
A new pulse replaces the current one.

## 3. Stimuli table (`emotion/stimuli.ts`)

| Event / signal | Δvalence | Δenergy | Emotion pulse | Bond |
|---|---|---|---|---|
| session_start (startup, resume) | +0.10 | +0.30 | excited | +0.2 (first of the day: +1) |
| session_start (clear, fork) | — | — | — | — |
| prompt | +0.02 | +0.10 | — | — |
| tool_start never-seen tool | +0.02 | +0.10 | — | — |
| tool_start (Edit/Write/MultiEdit/NotebookEdit) | 0 | +0.05 | — | — |
| tool_end test pass | +0.30 | +0.15 | happy (relieved if last test failed) | +0.3 |
| tool_end test fail | −0.25 | +0.10 | worried | — |
| 3+ fails in 10 min | −0.15 extra | −0.05 | sad | — |
| build fail / tool error / failed turn | −0.15 | +0.05 | worried | — |
| git_commit (successful tool_end only) | +0.35 | +0.20 | proud | +0.5 |
| git_push (successful tool_end only) | +0.25 | +0.20 | proud | +0.3 |
| todo all done (on the transition) | +0.30 | +0.10 | proud | +0.3 |
| dangerous command (tool_start) | −0.05 | +0.30 | startled | — |
| session newly waiting | 0 | +0.20 | — (label becomes alert) | — |
| turn_done (not failed) | +0.05 | −0.05 | — | +0.05 |
| hover | 0 | +0.02 | — | — |
| click | +0.10 | +0.05 | happy | +0.1 (max 1/day) |
| double-click (pet) | +0.20 | 0 | loved | +0.2 (max 2/day) |
| drag_start | 0 | +0.20 | startled | — |

Personality scaling: `Δvalence × (negative ? (1 − 0.5·cheer) : (0.75 + 0.5·cheer))`,
`Δenergy × (0.75 + 0.5·energy)`. For a never-seen project (on `prompt`) or tool (on
`tool_start`), that curious stimulus is multiplied by `1 + curiosity` (double at 1).

- **Interrupted** tool calls cause no error, no mood reaction and no stats.
- "Fails" for the sad window are failing tests, failing builds and tool errors (not API errors).
- `testsPassed` / `testsFailed` count test **runs**. `stats.sessions` counts startups only
  (a `session_start` with no source is treated as a startup).
- Stale and subagent events still feed emotion and stats.

Clamp all values to their ranges after applying. When one event carries several outcomes they
apply in the order test → error → sad → todo → commit → push, and the last pulse wins.

## 4. Decay (`emotion/mood.ts`)

Mood moves exponentially back to `baseline` with half-lives:
- valence: 4 min, energy: 2 min.
- After 15 min with no session events or touches, the energy baseline drops to 0.1 → `sleepy`.
  A waiting session keeps the pet awake. When it dozes off it may say one sleepy line.
- An event while asleep restores energy to the awake baseline, then: `startled` for 1 s, then
  the event's own pulse if it has one other than excited, otherwise `happy`.
- Click, double-click and drag wake the pet quietly. Hover does not wake it.

## 5. Deriving the label

Priority order (first match wins):
1. `alert` if any session is `waiting`
2. active pulse, if not expired
3. `sleepy` if asleep or energy < 0.15
4. `focused` if any session is `working`
5. `curious` if any session is `thinking`
6. `worried` if valence < −0.4
7. `content`

## 6. Bond, streak & milestones

- Bond levels: 0–19 *New friend*, 20–49 *Buddy*, 50–79 *Partner*, 80–100 *Best friend*.
- Each level adds line pools on top of lower ones; Partner and above unlock `dance`.
- Daily cap on bond gain: +5 per local day. Bond **never** decreases. Moving the clock back does
  not reset the cap. A click or pet only uses up its daily allowance if bond was really given.
- Streak: consecutive **local** days (`utcOffsetMinutes`) with a prompt or a session
  startup/resume. A gap restarts at 1. Breaking a streak never reduces bond and never triggers
  sad reactions.
- "First session of the day" and the greeting use a day that starts at **05:00** local, so a
  session just after midnight belongs to the night before.
- Milestones (stored once, celebrated once): first session, first commit together, 10/100/1000
  passing test runs, 7/30-day streak, first green test or build after 3 consecutive failures.

## 7. Wellbeing & ethics rules (must hold, tested)

- The pet never dies, starves, runs away or loses bond for being ignored.
- No guilt, begging or blame. Absence → happy to see you again. A test scans the default lines.
- Late night (00:30–05:00 local) with a session older than 2 h: at most one gentle line per
  night, triggered only by session activity. It counts as used only if it was shown.
- Failures are framed as teamwork, never blame.
- Quiet mode: no bubbles at all. Focus mode: only `alert` (needs input) and `done` bubbles.

## 8. Speech director (`speech.ts`)

- Pools in `src/core/lines/en.json`: key (emotion or occasion) → bond level → string[]. Pet
  packs can override. At least 12 lines per emotion at level `new`.
- Placeholders: `{project}`, `{tool}`, `{done}`, `{total}`, `{streak}` (only from 2 days),
  `{userName}`, `{commits}`, `{fixed}`. A line whose placeholders cannot all be filled is skipped.
- Cooldown 40 s at chattiness 0, 20 s at 0.5, 12 s at 1 (linear between). `alert`, `done` and
  milestone bubbles bypass it. A visible alert bubble is only replaced by another alert.
- Never repeat the last `min(10, poolSize − 1)` lines used from a pool. The last 60 templates
  (never filled text) are persisted for this.
- Bubbles last 4–6 s. Alert bubbles last up to 30 s and go once nothing is waiting.
- When several things happen at once, the first that is allowed wins: alert, milestone, recap,
  late night, welcome back, greeting (weekend or morning), done, emotion, small talk
  (`curious` for something new, `content` after clear/fork, `focused` for an edit after 5 quiet
  minutes).
- Morning greeting (05:00–12:00) or weekend line (from 05:00): once, on the first startup/resume
  of the day. Welcome back: first activity after a gap of 2+ calendar days.
- Daily recap: once per day, on the first `turn_done` after 17:00 local with at least one commit
  or fixed test (`{commits}`, `{fixed}`). If it could not be shown, it is tried again.

## 9. Optional AI lines (Phase 7, opt-in)

If enabled, at most one generated line per 10 minutes, generated from **signals only**
(emotion, project name, counts), never prompt text or code. Cache results; fall back to pools.

## 10. Tests (`tests/core/`)

- Decay converges to baseline; half-life math within tolerance.
- Personality scaling (cheerful pet is hurt less by failures).
- Label priority order.
- Relieved triggers only after a prior fail.
- Bond daily cap; streak logic across midnight and time zones.
- Ethics rules: no negative bond change from absence; late-night line max once per night.
- Speech cooldowns, no-repeat window, quiet/focus modes.
- Activity rules below.

## 11. Activity rules (`activity/`)

These refine `ARCHITECTURE.md` §5.

| Event | Session state |
|---|---|
| `session_start` | idle |
| `prompt` | thinking |
| `tool_start` | working; stays working until every tool in flight has ended |
| `tool_end` | thinking once no tool is in flight |
| `needs_input` | waiting |
| `turn_done` | done for 2 min, then idle |
| `turn_done` + `failed` | error for 8 s, then done |
| `session_end` | removed after 30 s |

- A failed (not interrupted) `tool_end` shows `error` for 8 s over whatever the state would
  otherwise be. A new prompt clears it. `waiting` shows over `error`.
- `waiting` is cleared by `tool_end` for the same tool (any tool if the request named none), a
  newer `tool_start`, `prompt` or `turn_done`. The newest request that names a tool wins.
- Subagent events (`agentId`) only refresh the session, except `needs_input` → waiting, cleared
  by that agent's `tool_end` (or a main `prompt` / `turn_done`), returning to the earlier state.
- Events older than the newest state-changing event of a session never change its state.
- Timeouts without events: thinking 10 min, working 15 min, waiting 60 min → idle. Sessions
  silent for 2 h are dropped.
- Todo: `signal.todo` sets the counts; `signal.task` updates a per-session map by id.
- Aggregate: waiting > error > working > thinking > done > idle, then most recent.
- `waitingCalm` is true once every waiting session has waited 30 s.
- Headline: `Needs you — proj`, `Working · Bash — proj`, `Thinking — proj`, `Done — proj`,
  `Hit an error — proj`, plus `(+N more)` for other non-idle sessions; null when idle.
- Effects: `notify` when a session newly starts waiting and on each applied `turn_done`. Text
  holds only project and tool names.
