import { describe, expect, it } from 'vitest';
import { analyzeCommand, failureResults, successResults } from '../../src/hook/outcome';

const passed = (command: string) => successResults(analyzeCommand(command, 'bash'));
const failed = (command: string, error = 'Exit code 1\nboom') =>
  failureResults(analyzeCommand(command, 'bash'), error);

describe('pass is only claimed when the exit status proves it', () => {
  it.each([
    'npm test',
    'npm test\n',
    'npm test;',
    'cd web && npm test',
    'cd web; npm test',
    'npm test && echo done',
    'npm test 2>&1',
    'npm test &> out.log',
    'cat input | npm test',
    'false || true && npm test',
    '(npm test)',
  ])('proven: %j', (command) => {
    expect(passed(command).testResult).toBe('pass');
  });

  it.each([
    'npm test; echo done',
    'npm test\necho done',
    'npm test || true',
    'npm test || echo failed',
    'npm test | tee log.txt',
    'npm test |& grep ok',
    'npm test &',
    'true || npm test',
    'true || cat x | npm test',
    '! npm test',
    '(npm test || true) && echo ok',
    '(cd web && npm test) || true',
    'if false; then npm test; fi',
    'npm test --help',
    'ls',
    `npm test ${'x'.repeat(70_000)}`,
  ])('not proven: %j', (command) => {
    expect(passed(command).testResult).toBeUndefined();
  });

  it('reports build and test independently', () => {
    expect(passed('npm run build && npm test')).toEqual({
      testResult: 'pass',
      buildResult: 'pass',
    });
    expect(passed('npm run build; npm test')).toEqual({ testResult: 'pass' });
    expect(passed('npm test && git commit -m x')).toEqual({ testResult: 'pass' });
  });
});

describe('fail is only claimed when it can be attributed', () => {
  it.each([
    'npm test',
    'cd web && npm test',
    'npm ci; npm test',
    'npm test && echo done',
    'cat input | npm test',
    'npm test 2>&1',
    'go test ./a && go test ./b',
  ])('test failure: %j', (command) => {
    expect(failed(command)).toEqual({ exitCode: 1, testResult: 'fail' });
  });

  it.each([
    'npm test; ls missing',
    'npm test | grep nothing',
    'npm test || exit 1',
    'npm run lint && npm test',
    'npm test && git commit -m x',
    'npm run build && npm test',
    'set -e; npm install; npm test',
    'npm test &',
    'ls missing',
  ])('exit code only: %j', (command) => {
    expect(failed(command)).toEqual({ exitCode: 1 });
  });

  it('attributes build failures', () => {
    expect(failed('npm run build', 'Exit code 2\nerror TS1005')).toEqual({
      exitCode: 2,
      buildResult: 'fail',
    });
  });

  it('needs an "Exit code N" line', () => {
    expect(failed('npm test', 'Command timed out after 2m')).toEqual({});
    expect(failed('npm test', '')).toEqual({});
    expect(failed('npm test', 'got Exit code 1 somewhere')).toEqual({});
    expect(failed('npm test', 'Exit code 3\r\nbad')).toMatchObject({ exitCode: 3 });
  });

  it('ignores exits that say nothing about the code', () => {
    for (const code of [124, 126, 127, 130, 137, 143, 9009]) {
      expect(failed('npm test', `Exit code ${code}`)).toEqual({ exitCode: code });
    }
    expect(failed('npm test', 'Exit code 1\nnpm error Missing script: "test"')).toEqual({
      exitCode: 1,
    });
    expect(failed('pytest', 'Exit code 5\nno tests ran')).toEqual({ exitCode: 5 });
  });

  it('works for PowerShell assignments and pipelines', () => {
    const analyse = (command: string) =>
      failureResults(analyzeCommand(command, 'powershell'), 'Exit code 1');
    expect(analyse('$env:CI = "1"; npm test').testResult).toBe('fail');
    expect(analyse('Set-Location "C:\\a b"; npm test').testResult).toBe('fail');
    expect(analyse('npm test | Select-Object -Last 5').testResult).toBeUndefined();
  });
});
