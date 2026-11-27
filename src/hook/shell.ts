// Splits a Bash or PowerShell command line into segments. Quoted text is replaced by a
// placeholder, so nothing inside quotes, comments or here-documents is ever classified.
import { skipHereDocs, skipPowerShellBlock, skipQuoted } from './skip';

export type Shell = 'bash' | 'powershell';
export type Operator = '&&' | '||' | '|' | ';' | '&';
export type Segment = { words: string[]; before: Operator | null; after: Operator | null };

export const QUOTED = '\u0000';

/** Newlines are reported as `;`. The last segment's `after` is null unless it is `&`. */
export function splitCommand(command: string, shell: Shell): Segment[] {
  const segments: Segment[] = [];
  const heredocs: string[] = [];
  const escape = shell === 'bash' ? '\\' : '`';
  let words: string[] = [];
  let word = '';
  let i = 0;

  const endWord = () => {
    if (word !== '') words.push(word);
    word = '';
  };
  const endSegment = (operator: Operator | null, newline = false) => {
    endWord();
    const last = segments[segments.length - 1];
    if (words.length > 0) {
      segments.push({ words, before: last?.after ?? null, after: operator });
      words = [];
    } else if (last && !newline && operator !== ';' && last.after === ';') {
      last.after = operator;
    }
  };

  while (i < command.length) {
    const char = command.charAt(i);
    const next = command.charAt(i + 1);
    const block = shell === 'powershell' ? skipPowerShellBlock(command, i) : null;
    if (block !== null) {
      if (command.charAt(i) === '@') word += QUOTED;
      i = block;
    } else if (char === escape) {
      // A backslash or backtick before a newline joins lines; otherwise it escapes one character.
      if (next === '\r' && command.charAt(i + 2) === '\n') i += 3;
      else {
        if (next !== '\n') word += next;
        i += 2;
      }
    } else if (char === "'" || char === '"') {
      word += QUOTED;
      i = skipQuoted(command, i, shell === 'bash');
    } else if (char === '#' && word === '') {
      while (i < command.length && command.charAt(i) !== '\n') i++;
    } else if (shell === 'bash' && char === '<' && next === '<') {
      const match = /^<<(-?)[ \t]*(['"]?)([A-Za-z_][\w-]*)\2/.exec(command.slice(i, i + 200));
      if (match?.[3] && command.charAt(i - 1) !== '<') heredocs.push(match[3]);
      const length = match ? match[0].length : command.charAt(i + 2) === '<' ? 3 : 2;
      i += length;
    } else if (char === '\n') {
      endSegment(';', true);
      i = heredocs.length > 0 ? skipHereDocs(command, i + 1, heredocs) : i + 1;
    } else if (char === ' ' || char === '\t' || char === '\r') {
      endWord();
      i++;
    } else if (char === ';') {
      endSegment(';');
      i++;
    } else if (char === '|') {
      if (command.charAt(i - 1) === '>') i++;
      else {
        endSegment(next === '|' ? '||' : '|');
        i += next === '|' || next === '&' ? 2 : 1;
      }
    } else if (char === '&') {
      if (next === '&') {
        endSegment('&&');
        i += 2;
      } else if (next === '>' || /[<>]/.test(command.charAt(i - 1))) {
        word += char; // redirection such as 2>&1 or &>file
        i++;
      } else if (shell === 'powershell' && words.length === 0 && word === '') {
        i++; // call operator
      } else {
        endSegment('&');
        i++;
      }
    } else {
      word += char;
      i++;
    }
  }
  endSegment(null);
  const last = segments[segments.length - 1];
  if (last && last.after !== '&') last.after = null;
  return segments;
}
