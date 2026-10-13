import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveManagerCommand } from '../src/package-manager.mjs';

test('release pack excludes stale build files and includes the complete offline executable graph', async t => {
  const stale = new URL('../dist/release-stale-fixture.txt', import.meta.url);
  await fs.writeFile(stale, 'This file must never ship.');
  t.after(() => fs.rm(stale, { force: true }));
  const command = await resolveManagerCommand('npm');
  const { stdout } = await promisify(execFile)(command.executable,
    [...command.prefix, 'pack', '--dry-run', '--json', '--ignore-scripts', '-w', 'werewolf-ui'],
    { cwd: fileURLToPath(new URL('../../../', import.meta.url)), timeout: 30000 });
  const [packed] = JSON.parse(stdout);
  assert.deepEqual(packed.files.map(file => file.path).sort(), [
    'LICENSE', 'README.md', 'data/manifest.json', 'dist/THIRD-PARTY-NOTICES.txt',
    'dist/cli.mjs', 'dist/core.mjs', 'dist/lint.mjs', 'dist/package-manager.mjs',
    'dist/paths.mjs', 'dist/project.mjs', 'package.json',
  ].sort());
  const metadata = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  for (const group of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    for (const [name, version] of Object.entries(metadata[group] ?? {})) {
      assert.ok(!name.startsWith('@werewolf-ui/') && !version.startsWith('workspace:'), name);
    }
  }
  assert.equal(metadata.private, true, 'Publication requires a separate reviewed change.');
});
