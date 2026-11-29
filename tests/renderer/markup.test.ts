import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from './helpers';

const renderer = join(ROOT, 'src', 'renderer');
const html = readFileSync(join(renderer, 'index.html'), 'utf8');
const chatHtml = readFileSync(join(renderer, 'chat.html'), 'utf8');
const files = readdirSync(renderer, { recursive: true, encoding: 'utf8' }).filter((file) =>
  file.endsWith('.ts'),
);
const read = (file: string) => readFileSync(join(renderer, file), 'utf8');
const sources = files.map(read);
const idsIn = (codes: string[]) =>
  codes.flatMap((code) =>
    [...code.matchAll(/byId(?:<\w+>)?\('([\w-]+)'\)/g)].map((match) => match[1]),
  );

describe('renderer markup', () => {
  it('declares the strict content security policy', () => {
    expect(html).toContain(
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'",
    );
  });

  it('has nothing inline or remote', () => {
    expect(html.match(/<script\b[^>]*>/g)).toEqual(['<script type="module" src="./main.ts">']);
    expect(html).not.toMatch(/<style|\sstyle=|\son[a-z]+=|https?:\/\//);
  });

  it('contains every element the code looks up', () => {
    const ids = idsIn(files.filter((file) => !file.startsWith('chat')).map(read));
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) expect(html).toContain(`id="${id}"`);
  });

  it('has a chat page with a strict policy and every element it looks up', () => {
    expect(chatHtml).toContain(
      "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'",
    );
    expect(chatHtml).not.toMatch(/<style|\sstyle=|\son[a-z]+=|https?:\/\//);
    const ids = idsIn(files.filter((file) => file.startsWith('chat')).map(read));
    expect(ids.length).toBeGreaterThan(10);
    for (const id of ids) expect(chatHtml).toContain(`id="${id}"`);
  });

  it('never injects data as HTML or imports CSS from scripts', () => {
    for (const code of sources) {
      expect(code).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/);
      // Vite would inject imported CSS as a <style> element, which the policy blocks.
      expect(code).not.toMatch(/import\s+['"][^'"]+\.css['"]/);
    }
  });
});
