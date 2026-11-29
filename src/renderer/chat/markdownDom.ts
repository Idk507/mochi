// Turns parsed Markdown into elements. Text only ever goes in with textContent.
import { parseMarkdown, type Span } from '../../core/markdown';

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = '',
): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), { textContent: text });
}

const inline = (parts: Span[]): Node[] =>
  parts.map(({ style, text }) =>
    style === 'plain'
      ? document.createTextNode(text)
      : element(style === 'bold' ? 'strong' : 'code', text),
  );

export function renderMarkdown(source: string): Node[] {
  return parseMarkdown(source).map((block) => {
    if (block.type === 'code') {
      const frame = element('pre');
      frame.append(element('code', block.text));
      if (block.language) frame.dataset['language'] = block.language;
      return frame;
    }
    if (block.type === 'list') {
      const list = element('ul');
      list.append(
        ...block.items.map((item) => {
          const row = element('li');
          row.append(...inline(item));
          return row;
        }),
      );
      return list;
    }
    const wrapper = element(block.type === 'heading' ? 'h2' : 'p');
    wrapper.append(...inline(block.spans));
    return wrapper;
  });
}
