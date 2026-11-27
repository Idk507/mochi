// What a (non-package-manager) program does, judged from its name and sub-command.
import type { CommandClass } from '../core/events';
import { gitSubcommand } from './dangerous';

type Rule = (args: string[], words: string[]) => CommandClass;

const always =
  (result: CommandClass): Rule =>
  () =>
    result;

/** Looks up the first non-flag argument. */
const bySub =
  (table: Record<string, CommandClass>): Rule =>
  (_args, words) =>
    table[words[0] ?? ''] ?? 'other';

const bundler: Rule = (_args, words) => (words[0] === 'build' ? 'build' : 'other');

const maven: Rule = (args, words) => {
  const skipped = args.some((arg) => /^-D(skipTests|maven\.test\.skip)(=true)?$/.test(arg));
  const has = (...goals: string[]) => goals.some((goal) => words.includes(goal));
  if (!skipped && has('test', 'verify', 'integration-test')) return 'test';
  if (has('compile', 'test-compile', 'package', 'verify', 'install')) return 'build';
  return has('dependency:resolve', 'dependency:go-offline') ? 'install' : 'other';
};

const gradle: Rule = (args) => {
  const tasks = args
    .filter((arg, i) => !arg.startsWith('-') && args[i - 1] !== '-x')
    .map((task) => task.split(':').pop() ?? '');
  if (tasks.some((task) => /^(test|check)$|Test$/.test(task))) return 'test';
  if (tasks.some((task) => /^lint/.test(task))) return 'lint';
  return tasks.some((task) => /^(build|assemble|compile|jar$)/.test(task)) ? 'build' : 'other';
};

const make: Rule = (args) => {
  if (args.includes('-n') || args.includes('--just-print')) return 'other';
  const targets = args.filter(
    (arg, i) => !/^-|=|^\d+$/.test(arg) && !/^-[Cf]$/.test(args[i - 1] ?? ''),
  );
  if (targets.some((target) => /^(test|check|tests)$/.test(target))) return 'test';
  if (targets.includes('lint')) return 'lint';
  if (targets.includes('install')) return 'install';
  const builds = targets.length === 0 || targets.some((t) => /^(build|all|compile)$/.test(t));
  return builds ? 'build' : 'other';
};

const RULES: Record<string, Rule> = {
  git: (args) => {
    const [sub, rest] = gitSubcommand(args);
    if (rest.includes('--dry-run') || rest.includes('--help')) return 'other';
    return sub === 'commit' ? 'git_commit' : sub === 'push' ? 'git_push' : 'other';
  },
  vitest: (_args, words) => (words[0] === 'list' || words[0] === 'init' ? 'other' : 'test'),
  jest: always('test'),
  mocha: always('test'),
  pytest: always('test'),
  'py.test': always('test'),
  unittest: always('test'),
  rspec: always('test'),
  phpunit: always('test'),
  playwright: bySub({ test: 'test', install: 'install' }),
  cypress: bySub({ run: 'test', install: 'install' }),
  go: (_args, words) =>
    words[0] === 'mod' && words[1] === 'download'
      ? 'install'
      : bySub({ test: 'test', build: 'build', vet: 'lint', get: 'install', install: 'install' })(
          _args,
          words,
        ),
  cargo: (args, words) => {
    if (args.includes('--no-run')) return 'build';
    return bySub({
      test: 'test',
      t: 'test',
      nextest: 'test',
      build: 'build',
      b: 'build',
      check: 'build',
      clippy: 'lint',
      add: 'install',
      install: 'install',
      fetch: 'install',
    })(args, words);
  },
  dotnet: bySub({
    test: 'test',
    build: 'build',
    publish: 'build',
    pack: 'build',
    restore: 'install',
    add: 'install',
    format: 'lint',
  }),
  swift: (args, words) =>
    words[0] === 'package' && words[1] === 'resolve'
      ? 'install'
      : bySub({ test: 'test', build: 'build' })(args, words),
  mvn: maven,
  mvnw: maven,
  gradle,
  gradlew: gradle,
  make,
  gmake: make,
  'mingw32-make': make,
  tsc: (args) => (args.includes('--init') ? 'other' : 'build'),
  vite: bundler,
  next: bundler,
  'electron-vite': bundler,
  ng: bySub({ build: 'build', test: 'test', lint: 'lint' }),
  webpack: always('build'),
  rollup: always('build'),
  tsup: always('build'),
  esbuild: always('build'),
  eslint: always('lint'),
  stylelint: always('lint'),
  flake8: always('lint'),
  pylint: always('lint'),
  mypy: always('lint'),
  rubocop: always('lint'),
  phpcs: always('lint'),
  phpstan: always('lint'),
  swiftlint: always('lint'),
  'golangci-lint': always('lint'),
  ruff: bySub({ check: 'lint' }),
  biome: bySub({ check: 'lint', lint: 'lint', ci: 'lint' }),
  prettier: (args) => (args.includes('--check') || args.includes('-c') ? 'lint' : 'other'),
  black: (args) => (args.includes('--check') ? 'lint' : 'other'),
  pip: bySub({ install: 'install' }),
  pip3: bySub({ install: 'install' }),
  pipx: bySub({ install: 'install' }),
  conda: bySub({ install: 'install' }),
  uv: (_args, words) =>
    words[0] === 'add' || words[0] === 'sync' || words[1] === 'install' ? 'install' : 'other',
  poetry: bySub({ install: 'install', add: 'install' }),
  gem: bySub({ install: 'install' }),
  bundle: bySub({ install: 'install', add: 'install' }),
  composer: bySub({ install: 'install', require: 'install', update: 'install' }),
  brew: bySub({ install: 'install' }),
  apt: bySub({ install: 'install' }),
  'apt-get': bySub({ install: 'install' }),
  winget: bySub({ install: 'install' }),
  choco: bySub({ install: 'install' }),
  'install-module': always('install'),
  'install-package': always('install'),
};

/** Flags that mean "describe, do not run": such a command must never count as a result. */
const INERT =
  /^(--version|--help|-h|--collect-only|--co|--listTests|--list-tests|--list|-list|--dry-run|--showConfig|--fixtures|--markers)$/;

export function classifyTool(program: string, args: string[]): CommandClass {
  const rule = Object.hasOwn(RULES, program) ? RULES[program] : undefined;
  if (!rule) return 'other';
  const words = args.filter((arg) => !/^[-+]/.test(arg));
  const result = rule(args, words);
  const checks = result === 'test' || result === 'build' || result === 'lint';
  return checks && args.some((arg) => INERT.test(arg)) ? 'other' : result;
}
