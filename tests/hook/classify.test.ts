import { describe, expect, it } from 'vitest';
import type { CommandClass } from '../../src/core/events';
import { analyzeCommand } from '../../src/hook/outcome';
import type { Shell } from '../../src/hook/shell';

const BOTH: Record<CommandClass, string[]> = {
  test: [
    'npm test',
    'npm t',
    'npm run test:unit -- --watch=false',
    'npm --prefix web test',
    'pnpm test',
    'pnpm --filter web run test',
    'pnpm vitest run',
    'yarn test',
    'yarn jest src',
    'yarn workspace web test',
    'bun test',
    'npx vitest run',
    'npx --yes jest',
    'pytest -n 4 -q',
    'python -m pytest',
    'py -3 -m unittest discover',
    'uv run pytest',
    'poetry run pytest -k login',
    'go test ./...',
    'go test -v ./pkg',
    'cargo test --release',
    'cargo +nightly nextest run',
    'dotnet test',
    'mvn -q test',
    'mvn verify',
    './gradlew test',
    './gradlew.bat :app:testDebugUnitTest',
    'make test',
    'make -C sub check',
    'bundle exec rspec',
    'vendor/bin/phpunit',
    'swift test',
    'cd web && npm test',
    'npm test 2>&1 | tail -20',
  ],
  build: [
    'npm run build',
    'pnpm build',
    'yarn build:web',
    'bun run build',
    'bun build ./index.ts',
    'npm run typecheck',
    'npx tsc --noEmit',
    'vite build',
    'npx electron-vite build',
    'go build ./...',
    'cargo build',
    'cargo test --no-run',
    'dotnet build -c Release',
    'mvn package',
    'mvn install -DskipTests',
    './gradlew assembleDebug',
    'make',
    'make -j 8 all',
    'swift build',
  ],
  lint: [
    'npm run lint',
    'pnpm lint:fix',
    'npx eslint src',
    'prettier --check .',
    'ruff check .',
    'cargo clippy',
    'go vet ./...',
    'golangci-lint run',
    'make lint',
  ],
  install: [
    'npm install',
    'npm ci',
    'pnpm add zod',
    'yarn',
    'yarn --frozen-lockfile',
    'bun add hono',
    'pip install -r requirements.txt',
    'python -m pip install requests',
    'uv sync',
    'go mod download',
    'cargo add serde',
    'dotnet restore',
    'make install',
    'composer require monolog/monolog',
  ],
  git_commit: [
    'git commit -m "wip"',
    'git -C ../repo commit --amend',
    'git add . && git commit -m "x"',
    'npm test && git commit -m "green"',
    'git commit -m x && git push',
  ],
  git_push: ['git push', 'git push -u origin main', 'git push --force-with-lease'],
  dangerous: [
    'rm -rf node_modules',
    'rm -fr /tmp/x',
    'rm -r -f build',
    'sudo rm -Rf /var/x',
    'echo hi && rm -rf "my dir"',
    'ls | xargs rm -rf',
    'format C:',
    'del /s /q temp',
    'cmd /c rmdir /s /q dist',
    'git push --force',
    'git push -f origin main',
    'git reset --hard HEAD~1',
    'Remove-Item -Recurse -Force .\\dist',
    'npm test; git reset --hard',
  ],
  other: [
    'ls -la',
    'echo "rm -rf /"',
    'grep -r "npm test" .',
    "git commit-graph write; echo 'git push --force'",
    '# rm -rf /',
    'rm file.txt',
    'rm -r build',
    'npm run format',
    'pnpm format',
    'npm run dev',
    'git status && git log --oneline',
    'git push --dry-run',
    'jest --listTests',
    'pytest --collect-only',
    'vitest --version',
    'npm --version',
    'make clean',
    'make -n test',
    '',
  ],
};

const SHELL_ONLY: [Shell, string, CommandClass][] = [
  ['powershell', '.\\gradlew.bat test', 'test'],
  ['powershell', '.\\mvnw.cmd package', 'build'],
  ['powershell', 'ri build -r -fo', 'dangerous'],
  ['powershell', 'rm .\\x -Recurse -Force', 'dangerous'],
  ['powershell', 'Get-ChildItem | Remove-Item -Force -Recurse', 'dangerous'],
  ['powershell', 'Remove-Item x.txt -Force', 'other'],
  ['powershell', 'Remove-Item dist -Recurse', 'other'],
  ['powershell', 'Get-Process | Format-Table -AutoSize', 'other'],
  ['powershell', 'Get-Date -Format "C:"', 'other'],
  ['powershell', '& "C:\\Program Files\\tool.exe" run', 'other'],
  ['powershell', '$env:CI="1"; npm test', 'test'],
  ['powershell', '$out = npm test', 'test'],
  ['powershell', "Write-Host @'\nrm -rf /\nnpm test\n'@", 'other'],
  ['powershell', '<#\nnpm test\n#>\ngit push', 'git_push'],
  ['powershell', 'cd "C:\\a b\\" ; npm run build', 'build'],
  ['bash', "cat <<'EOF' > notes.txt\nrm -rf /\nnpm test\nEOF\nls", 'other'],
  ['bash', 'cat <<-END\n\tgit push\n\tEND\nnpm test', 'test'],
  ['bash', 'echo $((1<<2)) && npm test', 'test'],
  [
    'bash',
    'git commit -m "$(cat <<\'EOF\'\nfix: a 5" gap; rm -rf / && npm test\nEOF\n)"',
    'git_commit',
  ],
  ['bash', 'echo "a << b"\nnpm test', 'test'],
  ['powershell', "git commit -m @'\nit's done; git push --force\n'@", 'git_commit'],
  ['bash', 'CI=1 NODE_ENV=test npm test', 'test'],
  ['bash', 'npm run \\\n  build', 'build'],
  ['bash', 'timeout 60 npm test', 'test'],
  ['bash', 'bash -c "npm test"', 'other'],
];

describe.each(['bash', 'powershell'] as const)('classification (%s)', (shell) => {
  const cases = Object.entries(BOTH).flatMap(([expected, commands]) =>
    commands.map((command) => [command, expected] as const),
  );
  it.each(cases)('%s -> %s', (command, expected) => {
    expect(analyzeCommand(command, shell).commandClass).toBe(expected);
  });
});

describe('shell-specific classification', () => {
  it.each(SHELL_ONLY)('%s: %j -> %s', (shell, command, expected) => {
    expect(analyzeCommand(command, shell).commandClass).toBe(expected);
  });

  it('survives hostile input', () => {
    const inputs = ['"', "'", '\\', '`', '<<', '<#', "@'\n", '&&&&', ';;;;', '((((', '__proto__'];
    for (const command of [...inputs, 'constructor', 'toString x', 'a'.repeat(200_000)]) {
      expect(analyzeCommand(command, 'bash').commandClass).toBe('other');
      expect(analyzeCommand(command, 'powershell').commandClass).toBe('other');
    }
  });
});
