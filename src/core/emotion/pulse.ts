// Short emotion pulses that sit on top of the derived label.
import { PULSE_MS } from '../config';

export type PulseEmotion = keyof typeof PULSE_MS;

export type Pulse = Readonly<{ emotion: PulseEmotion; start: number; end: number }>;

export function pulse(emotion: PulseEmotion, start: number): Pulse {
  return { emotion, start, end: start + PULSE_MS[emotion] };
}

/** A jolt, then the emotion that follows it. */
export function wakePulses(now: number, then: PulseEmotion): Pulse[] {
  const jolt = pulse('startled', now);
  return [jolt, pulse(then, jolt.end)];
}

export function activePulse(pulses: readonly Pulse[], now: number): PulseEmotion | null {
  return pulses.find((p) => now >= p.start && now < p.end)?.emotion ?? null;
}
