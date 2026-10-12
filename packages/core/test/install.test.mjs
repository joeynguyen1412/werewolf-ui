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

for (const names of [[], ['unknown'], ['utils'], ['tokens'], null, 'button', ['button', 1]]) {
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
