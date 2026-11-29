// A small, safe Markdown reader: it produces data, never HTML. Pure.

export type Span = { style: 'plain' | 'bold' | 'code'; text: string };

export type Block =
  | { type: 'paragraph' | 'heading'; spans: Span[] }
  | { type: 'list'; items: Span[][] }
  | { type: 'code'; text: string; language: string };

export function spans(text: string): Span[] {
  return text
    .split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/)
    .filter(Boolean)
    .map((part): Span => {
      if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
        return { style: 'code', text: part.slice(1, -1) };
      }
      if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
        return { style: 'bold', text: part.slice(2, -2) };
      }
      return { style: 'plain', text: part };
    });
}

const ITEM = /^\s*(?:[-*]|\d+\.)\s+(.*)$/;
const FENCE = /^```\s*([\w+-]*)/;

export function parseMarkdown(source: string): Block[] {
  const lines = source.replaceAll('\r\n', '\n').split('\n');
  const result: Block[] = [];
  let paragraph: string[] = [];
  const flush = (): void => {
    if (paragraph.length) result.push({ type: 'paragraph', spans: spans(paragraph.join('\n')) });
    paragraph = [];
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    const fence = line.match(FENCE);
    if (fence) {
      flush();
      const code: string[] = [];
      // An unclosed fence (still streaming) takes the rest.
      for (i += 1; i < lines.length && !lines[i]!.startsWith('```'); i += 1) code.push(lines[i]!);
      result.push({ type: 'code', text: code.join('\n'), language: fence[1] ?? '' });
    } else if (/^#{1,6}\s/.test(line)) {
      flush();
      result.push({ type: 'heading', spans: spans(line.replace(/^#+\s+/, '')) });
    } else if (ITEM.test(line)) {
      flush();
      const last = result.at(-1);
      const item = spans(line.match(ITEM)![1]!);
      if (last?.type === 'list' && ITEM.test(lines[i - 1] ?? '')) last.items.push(item);
      else result.push({ type: 'list', items: [item] });
    } else if (line.trim() === '') flush();
    else paragraph.push(line);
  }
  flush();
  return result;
}

/** What is worth reading aloud: no code blocks or symbols, and not too long. */
export function speakable(source: string, limit = 320): string {
  const text = parseMarkdown(source)
    .flatMap((block) => {
      if (block.type === 'code') return [];
      const parts = block.type === 'list' ? block.items : [block.spans];
      return parts.map((part) => part.map((span) => span.text).join(''));
    })
    .join('. ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 1))}...`;
}
