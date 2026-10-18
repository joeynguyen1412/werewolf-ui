import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveManagerCommand } from '../src/package-manager.mjs';
import { scan, trackedFiles, directoryFiles, PRO_LICENSE_MARKER, PRO_NAMESPACE } from '../scripts/pro-guard.mjs';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const files = entries => Object.entries(entries).map(([file, text]) => ({ path: file, read: async () => Buffer.from(text) }));
const registry = items => JSON.stringify({ items });

test('Pro directories and file names fail; similar free names pass', async () => {
  const hits = await scan(files({
    'registry/pro/blocks/settings-page.tsx': '',
    'registry/werewolf-pro/ui/billing.tsx': '',
    'registry/werewolf/blocks/pro-dashboard.tsx': '',
    'templates/Pro/app.tsx': '',
    'registry/werewolf/ui/progress.tsx': '',
    'packages/mcp/src/protocol-input.mjs': '',
    'apps/docs/proxy.ts': '',
    'docs/proposals/pro-repo-split.md': '',
  }));
  assert.deepEqual(hits.map(hit => hit.split(':')[0]), [
    'registry/pro/blocks/settings-page.tsx', 'registry/werewolf-pro/ui/billing.tsx',
    'registry/werewolf/blocks/pro-dashboard.tsx', 'templates/Pro/app.tsx',
  ]);
});

test('the Pro license identifier and namespace fail in code, not in docs that describe Pro', async () => {
  const hits = await scan(files({
    'registry/werewolf/blocks/sign-in.tsx': `// SPDX-License-Identifier: ${PRO_LICENSE_MARKER}\nexport {}`,
    'packages/cli/src/commands/add.mjs': `const item = '${PRO_NAMESPACE}settings-page';`,
    'skills/werewolf-design/SKILL.md': `Install ${PRO_NAMESPACE}settings-page.`,
    'docs/landing/presale.md': `npx werewolf-ui add ${PRO_NAMESPACE}settings-page`,
    'AGENTS.md': `Pro files carry ${PRO_LICENSE_MARKER}.`,
  }));
  assert.equal(hits.length, 3);
  assert.match(hits[0], /sign-in\.tsx: contains the Pro license identifier/);
  assert.match(hits[1], /add\.mjs: references the Pro namespace/);
  assert.match(hits[2], /SKILL\.md: references the Pro namespace/);
});

test('registry and manifest items marked Pro or under another license fail', async () => {
  const hits = await scan(files({
    'registry.json': registry([{ name: 'button' }, { name: 'settings-page', meta: { pro: true } }, { name: 'mit', license: 'MIT' }]),
    'data/manifest.json': registry([{ name: 'billing', license: 'Proprietary' }]),
  }));
  assert.deepEqual(hits, [
    'registry.json: item settings-page is marked meta.pro',
    'data/manifest.json: item billing has license Proprietary, not MIT',
  ]);
});

test('components.json may not declare a Pro registry', async () => {
  const hits = await scan(files({
    'components.json': JSON.stringify({ registries: {
      '@werewolf': 'https://werewolf-ui.vercel.app/r/{name}.json',
      '@werewolf-pro': { url: 'https://example.com/r/{name}.json' },
      '@paid': 'https://pro.example.com/r/{name}.json',
    } }),
  }));
  assert.deepEqual(hits, ['components.json: registry @werewolf-pro points at Pro', 'components.json: registry @paid points at Pro']);
});

test('the repository has no Pro files or references', async () => {
  const tracked = await trackedFiles(ROOT);
  assert.ok(tracked.some(file => file.path === 'registry.json'), 'git ls-files returned the repository');
  assert.deepEqual(await scan(tracked), []);
});

test('the packed npm tarball has no Pro source, and a Pro item in its manifest would fail', async t => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-pro-guard-'));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const command = await resolveManagerCommand('npm');
  const { stdout } = await run(command.executable,
    [...command.prefix, 'pack', '--json', '--ignore-scripts', '--pack-destination', temp, '-w', 'werewolf-ui'],
    { cwd: ROOT, timeout: 60000 });
  const [{ filename }] = JSON.parse(stdout);
  await run('tar', ['-xzf', path.join(temp, path.basename(filename)), '-C', temp]);
  const unpacked = path.join(temp, 'package');
  const packed = await directoryFiles(unpacked);
  assert.ok(packed.some(file => file.path === 'data/manifest.json'), 'the tarball ships the component catalog');
  // Nothing in the tarball is exempt: shipped Markdown counts too.
  const everything = { describesPro: () => false };
  assert.deepEqual(await scan(packed, everything), []);

  const manifestPath = path.join(unpacked, 'data/manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.items.push({ name: 'settings-page', meta: { pro: true }, files: [{ path: 'registry/pro/settings-page.tsx', content: `// ${PRO_LICENSE_MARKER}` }] });
  await fs.writeFile(manifestPath, JSON.stringify(manifest));
  const hits = await scan(await directoryFiles(unpacked), everything);
  assert.deepEqual(hits, [
    `data/manifest.json: contains the Pro license identifier ${PRO_LICENSE_MARKER}`,
    'data/manifest.json: item settings-page is marked meta.pro',
  ]);
});
