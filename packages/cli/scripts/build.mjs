import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { readPackageData } from './package-data.mjs';
import { bundleNotices } from './bundle-notices.mjs';

const { version } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
const root = new URL('../', import.meta.url);
const manifest = await readPackageData({ dataUrl: new URL('../core/data/manifest.json', root), version });
const cliBuild = await build({
  entryPoints: [fileURLToPath(new URL('src/bin.mjs', root))],
  mainFields: ['module', 'main'],
  outfile: fileURLToPath(new URL('dist/cli.mjs', root)),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  metafile: true,
  banner: { js: "#!/usr/bin/env node\nimport { createRequire as cliRequire } from 'node:module'; import { fileURLToPath as cliFilePath } from 'node:url'; import { dirname as cliDirname } from 'node:path'; const require = cliRequire(import.meta.url); const __filename = cliFilePath(import.meta.url); const __dirname = cliDirname(__filename);" },
  define: { WEREWOLF_VERSION: JSON.stringify(version) },
});
await fs.chmod(new URL('dist/cli.mjs', root), 0o755);
const coreBuild = await build({
  entryPoints: [fileURLToPath(new URL('../core/src/index.mjs', root))],
  outfile: fileURLToPath(new URL('dist/core.mjs', root)),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  metafile: true,
  // Dependencies in the token writer include CommonJS modules that require Node builtins.
  banner: { js: "import { createRequire } from 'node:module'; import { fileURLToPath as coreFilePath } from 'node:url'; import { dirname as coreDirname } from 'node:path'; const require = createRequire(import.meta.url); const __filename = coreFilePath(import.meta.url); const __dirname = coreDirname(__filename);" },
});
const projectBuild = await build({
  entryPoints: ['project', 'paths', 'package-manager'].map(name => fileURLToPath(new URL(`src/${name}.mjs`, root))),
  outdir: fileURLToPath(new URL('dist/', root)),
  outExtension: { '.js': '.mjs' },
  mainFields: ['module', 'main'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  metafile: true,
  banner: { js: "import { createRequire as bundleRequire } from 'node:module'; const require = bundleRequire(import.meta.url);" },
});
const extractionBuild = await build({
  entryPoints: [fileURLToPath(new URL('../core/src/lint/index.mjs', root))],
  outfile: fileURLToPath(new URL('dist/lint.mjs', root)),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  metafile: true,
  banner: { js: "import { createRequire as extractionRequire } from 'node:module'; import { fileURLToPath as extractionFilePath } from 'node:url'; import { dirname as extractionDirname } from 'node:path'; const require = extractionRequire(import.meta.url); const __filename = extractionFilePath(import.meta.url); const __dirname = extractionDirname(__filename);" },
});
await fs.writeFile(new URL('dist/THIRD-PARTY-NOTICES.txt', root), await bundleNotices({
  inputs: { ...cliBuild.metafile.inputs, ...coreBuild.metafile.inputs, ...projectBuild.metafile.inputs, ...extractionBuild.metafile.inputs },
}));
await fs.mkdir(new URL('data/', root), { recursive: true });
await fs.writeFile(new URL('data/manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
