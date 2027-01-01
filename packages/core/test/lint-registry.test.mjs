import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createCore } from '../src/index.mjs';

const core = await createCore({ dataUrl: new URL('../data/manifest.json', import.meta.url) });
const root = new URL('../../../registry/', import.meta.url);

test('every registry file that lint reads passes it with no errors', async () => {
  const paths = (await readdir(root, { recursive: true })).map(name => name.replaceAll('\\', '/')).filter(name => /\.(?:tsx?|css)$/.test(name));
  for (const folder of ['werewolf/ui/', 'werewolf/vue/', 'werewolf/svelte/', 'werewolf/angular/']) assert.ok(paths.some(name => name.startsWith(folder)), folder);
  const errors = [];
  for (const path of paths) {
    const { diagnostics } = await core.lint({ files: [{ path, content: await readFile(new URL(path, root), 'utf8') }] });
    assert.ok(!diagnostics.some(d => d.code === 'WW_TRUNCATED'), path);
    errors.push(...diagnostics.filter(d => d.severity === 'error').map(d => `${d.file}:${d.range.start.line} ${d.code} ${d.message}`));
  }
  assert.deepEqual(errors, []);
});
