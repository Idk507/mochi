import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from './helpers';

const renderer = join(ROOT, 'src', 'renderer');
const html = readFileSync(join(renderer, 'index.html'), 'utf8');
const sources = readdirSync(renderer, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.ts'))
  .map((file) => readFileSync(join(renderer, file), 'utf8'));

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
    const ids = sources.flatMap((code) =>
      [...code.matchAll(/byId(?:<\w+>)?\('([\w-]+)'\)/g)].map((match) => match[1]),
    );
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) expect(html).toContain(`id="${id}"`);
  });

  it('never injects data as HTML or imports CSS from scripts', () => {
    for (const code of sources) {
      expect(code).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/);
      // Vite would inject imported CSS as a <style> element, which the policy blocks.
      expect(code).not.toMatch(/import\s+['"][^'"]+\.css['"]/);
    }
  });
});
