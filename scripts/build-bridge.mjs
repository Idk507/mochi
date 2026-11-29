// Bundles the hook client and the CLI into single dependency-free files.
// The CLI is written twice: dist/ for `npm link`, plugin/dist/ so the plugin works on its own.
import { chmodSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const shared = { bundle: true, platform: 'node', format: 'cjs', target: 'node18', minify: false };

await build({
  ...shared,
  entryPoints: [join(root, 'src', 'hook', 'index.ts')],
  outfile: join(root, 'plugin', 'dist', 'hook.js'),
});

// Used only by the app's own chat sessions, to ask the user before Claude acts. It is part of
// the app, not the plugin, so it is built outside `plugin/`.
await build({
  ...shared,
  entryPoints: [join(root, 'src', 'hook', 'approve.ts')],
  outfile: join(root, 'dist', 'approve.js'),
});

const cli = join(root, 'dist', 'cli.js');
await build({
  ...shared,
  entryPoints: [join(root, 'src', 'cli', 'index.ts')],
  outfile: cli,
  banner: { js: '#!/usr/bin/env node' },
});
const pluginCli = join(root, 'plugin', 'dist', 'cli.js');
copyFileSync(cli, pluginCli);
chmodSync(cli, 0o755);
chmodSync(pluginCli, 0o755);
console.log('Built plugin/dist/hook.js, plugin/dist/cli.js, dist/cli.js and dist/approve.js');
