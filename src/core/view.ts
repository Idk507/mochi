// Everything the renderer draws, derived from the brain.
import { isWaitingCalm, sessionViews } from './activity/tracker';
import { bondView } from './bond';
import { isAsleep, type BrainData } from './brain-state';
import { localTime } from './clock';
import { deriveEmotion } from './emotion/label';
import { allowedByMode } from './speech';
import type { ActivityState, BrainContext, PetViewState, SessionView } from './types';
import { chooseOutfit, wardrobe } from './wardrobe';

const TITLES: Record<Exclude<ActivityState, 'idle'>, string> = {
  waiting: 'Needs you',
  error: 'Hit an error',
  working: 'Working',
  thinking: 'Thinking',
  done: 'Done',
};

/** `sessions` must already be sorted, most important first. */
export function headline(sessions: readonly SessionView[]): string | null {
  const [top, ...rest] = sessions;
  if (!top || top.activity === 'idle') return null;
  const tool = top.activity === 'working' && top.tool ? ` · ${top.tool}` : '';
  const title = top.detail ?? `${TITLES[top.activity]}${tool}`;
  const others = rest.filter((session) => session.activity !== 'idle').length;
  const more = others ? ` (+${others} more)` : '';
  return `${title} — ${top.project}${more}`;
}

/** `brain` must already be advanced to `ctx.now`. */
export function viewOf(brain: BrainData, ctx: BrainContext): PetViewState {
  const { saved } = brain;
  const { settings, now } = ctx;
  const sessions = sessionViews(brain.sessions, now);
  const bond = bondView(saved.bond);
  const bubble = brain.voice.bubble;
  const items = wardrobe({ bond: saved.bond, milestones: saved.milestones });
  const month = Number(localTime(now, ctx.utcOffsetMinutes).day.slice(5, 7));
  return {
    emotion: deriveEmotion({
      activities: sessions.map((session) => session.activity),
      pulses: brain.pulses,
      asleep: isAsleep(brain, now),
      mood: saved.mood,
      now,
    }),
    activity: sessions[0]?.activity ?? 'idle',
    waitingCalm: isWaitingCalm(sessions, now),
    headline: headline(sessions),
    sessions,
    bubble: bubble && allowedByMode(bubble.kind, settings) ? { ...bubble } : null,
    todo: sessions.find((s) => s.activity !== 'idle' && s.todo)?.todo ?? null,
    bond,
    streakDays: saved.streak.days,
    stats: { ...saved.stats },
    mood: { ...saved.mood },
    danceUnlocked: bond.level === 'partner' || bond.level === 'best',
    petId: settings.petId,
    tucked: !settings.visible,
    scale: settings.scale,
    opacity: settings.opacity,
    quiet: settings.quiet,
    focus: settings.focus,
    osNotifications: settings.osNotifications,
    sounds: settings.sounds,
    effects: settings.effects,
    outfit: chooseOutfit(settings.outfit, items, { focusing: brain.timer !== null, month }),
    outfitChoice: settings.outfit,
    wardrobe: items,
    timer: brain.timer ? { ...brain.timer } : null,
  };
}
