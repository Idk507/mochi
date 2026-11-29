// The files Codex reads must agree with each other and with the Claude Code plugin.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ROOT } from './helpers';

type Handler = { command: string; async?: boolean };
type Hooks = { hooks: Record<string, { hooks: Handler[] }[]> };
type Manifest = { name: string; version: string; hooks: string; interface: { logo: string } };
type Marketplace = { name: string; plugins: { name: string; source: { path: string } }[] };

const read = <T>(...parts: string[]) => JSON.parse(readFileSync(join(ROOT, ...parts), 'utf8')) as T;

describe('the Codex plugin', () => {
  const manifest = read<Manifest>('plugin', '.codex-plugin', 'plugin.json');

  it('matches the Claude Code plugin and points at real files', () => {
    const claude = read<Manifest>('plugin', '.claude-plugin', 'plugin.json');
    expect(manifest).toMatchObject({ name: claude.name, version: claude.version });
    for (const file of [manifest.hooks, manifest.interface.logo, 'dist/hook.js']) {
      expect(existsSync(join(ROOT, 'plugin', file))).toBe(true);
    }
  });

  it('is offered by the marketplace', () => {
    const market = read<Marketplace>('.agents', 'plugins', 'marketplace.json');
    expect(market.name).toBe(read<Marketplace>('.claude-plugin', 'marketplace.json').name);
    expect(market.plugins).toMatchObject([{ name: 'mochi', source: { path: './plugin' } }]);
  });

  it('runs every hook in the background except the quick one at the end', () => {
    const { hooks } = read<Hooks>('plugin', 'hooks', 'codex.json');
    for (const [event, groups] of Object.entries(hooks)) {
      const [handler] = groups[0]!.hooks;
      expect(handler?.command).toBe('node "${PLUGIN_ROOT}/dist/hook.js" codex');
      expect(handler?.async ?? false).toBe(event !== 'SessionEnd');
    }
    expect(Object.keys(hooks)).toHaveLength(9);
  });
});
