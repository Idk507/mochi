// Local-time helpers. The offset is passed in, so nothing here reads the system clock.
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

export type LocalTime = {
  /** Local "YYYY-MM-DD". */
  day: string;
  /** Minutes since local midnight. */
  minutes: number;
  weekend: boolean;
};

export function localTime(now: number, utcOffsetMinutes: number): LocalTime {
  const date = new Date(now + utcOffsetMinutes * MINUTE);
  const weekday = date.getUTCDay();
  return {
    day: date.toISOString().slice(0, 10),
    minutes: date.getUTCHours() * 60 + date.getUTCMinutes(),
    weekend: weekday === 0 || weekday === 6,
  };
}

/** Whole days from one "YYYY-MM-DD" to another; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}
