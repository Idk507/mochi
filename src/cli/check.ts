// One line of `mochi doctor` output.
export type Check = { level: 'ok' | 'warn' | 'fail'; text: string };

export const ok = (text: string): Check => ({ level: 'ok', text });
export const warn = (text: string): Check => ({ level: 'warn', text });
export const fail = (text: string): Check => ({ level: 'fail', text });
