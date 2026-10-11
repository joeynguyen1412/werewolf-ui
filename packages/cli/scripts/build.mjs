import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { readPackageData } from './package-data.mjs';

const { version } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
const root = new URL('../', import.meta.url);
const manifest = await readPackageData({ dataUrl: new URL('../core/data/manifest.json', root), version });
await build({
  entryPoints: [fileURLToPath(new URL('src/bin.mjs', root))],
  outfile: fileURLToPath(new URL('dist/cli.mjs', root)),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  banner: { js: '#!/usr/bin/env node' },
  define: { WEREWOLF_VERSION: JSON.stringify(version) },
});
await fs.chmod(new URL('dist/cli.mjs', root), 0o755);
await build({
  entryPoints: [fileURLToPath(new URL('../core/src/index.mjs', root))],
  outfile: fileURLToPath(new URL('dist/core.mjs', root)),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
});
await fs.mkdir(new URL('data/', root), { recursive: true });
await fs.writeFile(new URL('data/manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
