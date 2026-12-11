import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createCore } from '../src/index.mjs';
import { validateAssets } from '../src/validate-assets.mjs';

const dataUrl = new URL('../data/manifest.json', import.meta.url);
const core = await createCore({ dataUrl });

test('installation closure is topological, isolated and shared across requested components', () => {
  const resolved = core.resolveComponents({ names: ['sheet', 'button', 'input', 'sheet'] });
  assert.deepEqual(resolved.items.map(item => item.name), ['utils', 'tokens', 'button', 'dialog', 'sheet', 'input']);
  assert.deepEqual(resolved.componentNames, ['button', 'dialog', 'sheet', 'input']);
  resolved.items[0].files[0].content = 'consumer edit';
  assert.notEqual(core.resolveComponents({ names: ['button'] }).items[0].files[0].content, 'consumer edit');
});

test('agent-bridge is added by name with the support item it needs, unlike the other support items', () => {
  const resolved = core.resolveComponents({ names: ['agent-bridge', 'input'] });
  assert.deepEqual(resolved.items.map(item => item.name), ['utils', 'agent-bridge', 'tokens', 'input']);
  assert.deepEqual(resolved.componentNames, ['agent-bridge', 'input']);
});

for (const names of [[], ['unknown'], ['utils'], ['tokens'], ['behaviors'], null, 'button', ['button', 1]]) {
  test(`rejects invalid installation requests ${JSON.stringify(names)}`, () => {
    assert.throws(() => core.resolveComponents({ names }), { exitCode: 2 });
  });
}

for (const [label, dependency] of [['cycle', 'button'], ['missing dependency', 'missing']]) {
  test(`validated installation catalog rejects ${label}`, async () => {
    const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
    manifest.items.find(item => item.name === 'utils').registryDependencies = [dependency];
    assert.throws(() => validateAssets(manifest), { code: 'WW_ASSETS' });
  });
}

test('a remote item may name any catalog item it needs, including support items', () => {
  const resolved = core.resolveComponents({ names: [], dependencies: [{ name: 'utils', requiredBy: '@acme/page' }, { name: 'button', requiredBy: '@acme/page' }] });
  assert.deepEqual(resolved.items.map(item => item.name), ['utils', 'tokens', 'button']);
  assert.deepEqual(resolved.componentNames, ['button']);
  assert.throws(() => core.resolveComponents({ names: [], dependencies: [{ name: 'nope', requiredBy: '@acme/page' }] }), { code: 'WW_COMPONENT', message: /needed by @acme\/page/ });
});
