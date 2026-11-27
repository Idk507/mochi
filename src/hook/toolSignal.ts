// Derived signals for tool events. Reads tool input locally; only counts and classes come out.
import type { PetSignal } from '../core/events';
import { analyzeCommand, failureResults, successResults } from './outcome';
import type { HookPayload } from './payload';

export type ToolPhase = 'start' | 'success' | 'failure';

/** A short alphanumeric extension such as `.ts`, or nothing. */
export function fileExtension(path: string): string | undefined {
  const base = path.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  const ext = dot > 0 ? base.slice(dot + 1) : '';
  return /^[A-Za-z0-9]{1,10}$/.test(ext) ? `.${ext.toLowerCase()}` : undefined;
}

export function todoCounts(todos: unknown): PetSignal['todo'] {
  if (!Array.isArray(todos)) return undefined;
  const done = todos.filter(
    (todo: unknown) =>
      typeof todo === 'object' && todo !== null && 'status' in todo && todo.status === 'completed',
  ).length;
  return { done, total: todos.length };
}

function ranToCompletion(payload: HookPayload): boolean {
  const input = payload.tool_input;
  const response = payload.tool_response;
  return !(
    input?.['run_in_background'] === true ||
    response?.['interrupted'] === true ||
    response?.['backgroundTaskId'] !== undefined
  );
}

export function toolSignal(payload: HookPayload, phase: ToolPhase): PetSignal {
  const signal: PetSignal = {};
  const input = payload.tool_input;
  const path = input?.['file_path'];
  if (typeof path === 'string') {
    const ext = fileExtension(path);
    if (ext) signal.fileExt = ext;
  }
  if (phase === 'failure') {
    signal.failed = true;
    if (payload.is_interrupt === true) signal.interrupted = true;
  }
  if (phase === 'success' && payload.tool_name === 'TodoWrite') {
    const todo = todoCounts(input?.['todos']);
    if (todo) signal.todo = todo;
  }
  const command = input?.['command'];
  const shell =
    payload.tool_name === 'Bash'
      ? 'bash'
      : payload.tool_name === 'PowerShell'
        ? 'powershell'
        : null;
  if (!shell || typeof command !== 'string') return signal;

  const analysis = analyzeCommand(command, shell);
  signal.commandClass = analysis.commandClass;
  if (phase === 'success') {
    if (payload.tool_response?.['interrupted'] === true) signal.interrupted = true;
    if (ranToCompletion(payload)) Object.assign(signal, successResults(analysis));
  } else if (phase === 'failure' && payload.is_interrupt !== true) {
    const results = failureResults(analysis, payload.error ?? '');
    if (input?.['run_in_background'] === true) {
      delete results.testResult;
      delete results.buildResult;
    }
    Object.assign(signal, results);
  }
  return signal;
}
