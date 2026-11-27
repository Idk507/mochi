// Strips keywords, environment assignments and runner wrappers to find the real program.

const KEYWORDS = new Set([
  'if',
  'then',
  'else',
  'elif',
  'do',
  'while',
  'until',
  '!',
  '{',
  '(',
  '}',
]);
const PREFIXES = new Set([
  'sudo',
  'doas',
  'time',
  'nice',
  'nohup',
  'command',
  'exec',
  'env',
  'cross-env',
  'stdbuf',
  'winpty',
  'xargs',
  'timeout',
  'npx',
  'bunx',
  'pnpx',
]);
const RUNNERS: Record<string, readonly string[]> = {
  npm: ['exec'],
  pnpm: ['exec', 'dlx'],
  yarn: ['exec', 'dlx'],
  bun: ['x'],
  uv: ['run'],
  poetry: ['run'],
  pipenv: ['run'],
  pdm: ['run'],
  hatch: ['run'],
  rye: ['run'],
  bundle: ['exec'],
};

/** `./gradlew.bat` and `/usr/bin/pytest` become `gradlew` and `pytest`. */
export function programName(word: string): string {
  const base =
    word
      .replace(/^[({]+/, '')
      .split(/[\\/]/)
      .pop() ?? '';
  return base.toLowerCase().replace(/\.(exe|cmd|bat|ps1)$/, '');
}

/** Returns [program, ...arguments] with wrappers removed; empty when nothing runs. */
export function unwrap(words: readonly string[]): string[] {
  const rest = words.map((word) => word.replace(/^\(+|\)+$/g, '')).filter((word) => word !== '');
  const skipFlags = () => {
    while (rest[0]?.startsWith('-')) rest.shift();
  };
  for (;;) {
    const first = rest[0];
    if (first === undefined) return [];
    const name = programName(first);
    const second = rest[1]?.toLowerCase() ?? '';
    if (KEYWORDS.has(first) || /^([A-Za-z_]\w*|\$[\w:]+)=/.test(first)) {
      rest.shift();
    } else if (first.startsWith('$') && rest[1] === '=') {
      rest.splice(0, 2); // PowerShell assignment: $out = npm test
    } else if (PREFIXES.has(name)) {
      rest.shift();
      skipFlags();
      if (name === 'timeout' && /^\d/.test(rest[0] ?? '')) rest.shift();
    } else if (name === 'cmd' && /^\/{1,2}c$/.test(second)) {
      rest.splice(0, 2);
    } else if (Object.hasOwn(RUNNERS, name) && RUNNERS[name]?.includes(second)) {
      rest.splice(0, 2);
      skipFlags();
    } else if (/^(python[\d.]*|py)$/.test(name)) {
      const flag = rest.indexOf('-m');
      if (flag < 1 || !rest.slice(1, flag).every((word) => word.startsWith('-'))) {
        return [name, ...rest.slice(1)];
      }
      rest.splice(0, flag + 1);
    } else {
      return [name, ...rest.slice(1)];
    }
  }
}
