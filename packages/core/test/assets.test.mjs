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
  ['an expression with an unknown token', manifest => { manifest.items.find(item => item.name === 'button').spec.tokens.base.root.height = { expr: 'size-element-md / 2 + made-up-token' }; }],
  ['an expression outside the grammar', manifest => { manifest.items.find(item => item.name === 'button').spec.tokens.base.root.height = { expr: 'size-element-md ** 2' }; }],
  ['an expression that is not a string', manifest => { manifest.items.find(item => item.name === 'button').spec.tokens.base.root.height = { expr: 12 }; }],
  ['wrong schema version', manifest => { manifest.schemaVersion = 2; }],
  ['invalid chart order in alias', manifest => { manifest.tokens.alias.color.chart = {}; }],
  ['legacy string accent in seed', manifest => { manifest.tokens.seed.seed.accent.$value = '#111111'; }],
  ['mismatched hex and components in seed', manifest => { manifest.tokens.seed.seed.accent.$value.hex = '#000000'; }],
  ['legacy string radius-base in seed', manifest => { manifest.tokens.seed.seed['radius-base'] = { $type: 'string', $value: 'default' }; }],
  ['density in seed', manifest => { manifest.tokens.seed.seed.density = { $type: 'string', $value: 'compact' }; }],
]) {
  test(`asset loading rejects ${label}`, async t => {
    const filename = await mutatedAssets(t, mutate);
    await assert.rejects(loadAssets(filename), { code: 'WW_ASSETS' });
  });
}

test('asset loading accepts an expression over public tokens, with a prop placeholder', async t => {
  const filename = await mutatedAssets(t, manifest => {
    const root = manifest.items.find(item => item.name === 'button').spec.tokens.base.root;
    root.height = { expr: 'size-element-${size} / 2 + 2 * border-width' };
  });
  const assets = await loadAssets(filename);
  assert.ok(assets);
});

test('asset loading does not require manifest.tokens.chart', async t => {
  const filename = await mutatedAssets(t, manifest => {
    delete manifest.tokens.chart;
  });
  const assets = await loadAssets(filename);
  assert.ok(assets);
});
