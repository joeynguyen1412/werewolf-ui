import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { loadAssets } from '../src/assets.mjs';

const dataUrl = new URL('../data/manifest.json', import.meta.url);

async function mutatedAssets(t, change) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-assets-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  change(manifest);
  const filename = path.join(root, 'manifest.json');
  await fs.writeFile(filename, JSON.stringify(manifest));
  return filename;
}

for (const [label, mutate] of [
  ['duplicate item names', manifest => manifest.items.push(manifest.items[0])],
  ['unresolved dependencies', manifest => manifest.items[0].registryDependencies.push('missing-item')],
  ['cycles', manifest => manifest.items[0].registryDependencies.push('button')],
  ['missing source', manifest => delete manifest.items[0].files[0].content],
  ['missing specs', manifest => delete manifest.items.find(item => item.name === 'button').spec],
  ['unknown token bindings', manifest => { manifest.items.find(item => item.name === 'button').spec.tokens.base.root.color = 'color-made-up'; }],
  ['wrong schema version', manifest => { manifest.schemaVersion = 2; }],
]) {
  test(`asset loading rejects ${label}`, async t => {
    const filename = await mutatedAssets(t, mutate);
    await assert.rejects(loadAssets(filename), { code: 'WW_ASSETS' });
  });
}
