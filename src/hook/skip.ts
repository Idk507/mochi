// Skips over multi-line literals whose contents must not be read as commands.

/** Returns the index after the last here-document terminator (consumes `delimiters`). */
export function skipHereDocs(command: string, from: number, delimiters: string[]): number {
  let i = from;
  while (delimiters.length > 0 && i < command.length) {
    const newline = command.indexOf('\n', i);
    const end = newline === -1 ? command.length : newline;
    if (command.slice(i, end).trim() === delimiters[0]) delimiters.shift();
    i = end + 1;
  }
  delimiters.length = 0;
  return i;
}

/**
 * Returns the index after the string that opens at `open`. In Bash, `"$(cat <<'EOF' ... )"`
 * (a common way to write commit messages) may contain unbalanced quotes inside the
 * here-document, so that body is skipped as a whole.
 */
export function skipQuoted(command: string, open: number, bash: boolean): number {
  const quote = command.charAt(open);
  const escape = bash ? '\\' : '`';
  let substitution = false;
  let i = open + 1;
  while (i < command.length && command.charAt(i) !== quote) {
    if (quote === '"') {
      if (command.charAt(i) === escape) {
        i += 2;
        continue;
      }
      substitution ||= bash && command.startsWith('$(', i);
      if (substitution && command.startsWith('<<', i)) {
        const delimiter = /^<<-?[ \t]*(['"]?)([A-Za-z_][\w-]*)\1/.exec(command.slice(i, i + 200));
        const newline = command.indexOf('\n', i);
        if (delimiter?.[2] && newline !== -1) {
          i = skipHereDocs(command, newline + 1, [delimiter[2]]);
          continue;
        }
      }
    }
    i++;
  }
  return i + 1;
}

/** PowerShell `<# comment #>` and `@' here-string '@`. Null when none starts at `i`. */
export function skipPowerShellBlock(command: string, i: number): number | null {
  const open = command.slice(i, i + 2);
  if (open === '<#') {
    const end = command.indexOf('#>', i + 2);
    return end === -1 ? command.length : end + 2;
  }
  if ((open === "@'" || open === '@"') && /^[ \t]*\r?\n/.test(command.slice(i + 2, i + 40))) {
    const close = `\n${open.charAt(1)}@`;
    const end = command.indexOf(close, i + 2);
    return end === -1 ? command.length : end + close.length;
  }
  return null;
}
