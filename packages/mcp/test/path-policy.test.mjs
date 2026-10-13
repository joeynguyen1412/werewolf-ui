import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers } from '../src/server.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const source = 'export const App = () => <div className="p-4" />;';
async function fixture(t) {
  const parent = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-mcp-path-')));
  t.after(() => fs.rm(parent, { recursive: true, force: true }));
  const root = path.join(parent, 'app');
  await fs.mkdir(root);
  await fs.writeFile(path.join(root, 'App.tsx'), source);
  await fs.writeFile(path.join(parent, 'outside.tsx'), source);
  return { root, parent, handlers: toolHandlers({ core, projectRoot: root }) };
}

test('disk lint reads scoped source files and returns relative labels', async t => {
  const { handlers } = await fixture(t);
  const result = await handlers.lint({ paths: ['App.tsx'] });
  assert.equal(result.structuredContent.ok, true);
  assert.deepEqual(result.structuredContent.data.checkedFiles, ['App.tsx']);
  assert.ok(result.structuredContent.data.diagnostics.some(d => d.code === 'WW_SPACING'));
});
for (const input of ['../outside.tsx', '/outside.tsx', 'C:\\outside.tsx', '..\\outside.tsx', '.', 'config.json', 'App.tsx/*']) {
  test(`disk lint rejects non-source selection ${input}`, async t => {
    const { handlers } = await fixture(t);
    const result = await handlers.lint({ paths: [input] });
    assert.equal(result.structuredContent.ok, false);
    assert.equal(result.structuredContent.diagnostics[0].code, 'WW_PATH');
  });
}
test('encoded traversal stays literal and directories are rejected', async t => {
  const { root, handlers } = await fixture(t);
  await fs.mkdir(path.join(root, '%2e%2e'));
  await fs.writeFile(path.join(root, '%2e%2e', 'App.tsx'), source);
  assert.equal((await handlers.lint({ paths: ['%2e%2e/App.tsx'] })).structuredContent.ok, true);
  await fs.mkdir(path.join(root, 'directory.tsx'));
  assert.equal((await handlers.lint({ paths: ['directory.tsx'] })).structuredContent.diagnostics[0].code, 'WW_PATH');
});
test('disk lint rejects escaping and internal symlinks, including ancestors', async t => {
  const { root, parent, handlers } = await fixture(t);
  await fs.symlink(path.join(parent, 'outside.tsx'), path.join(root, 'escape.tsx'));
  await fs.symlink(path.join(root, 'App.tsx'), path.join(root, 'internal.tsx'));
  await fs.symlink(parent, path.join(root, 'ancestor'));
  for (const input of ['escape.tsx', 'internal.tsx', 'ancestor/outside.tsx']) {
    assert.equal((await handlers.lint({ paths: [input] })).structuredContent.diagnostics[0].code, 'WW_PATH');
  }
});
test('scanner size and encoding failures retain explicit coverage and diagnostics', async t => {
  const { root, handlers } = await fixture(t);
  await fs.writeFile(path.join(root, 'large.tsx'), ' '.repeat(1048577));
  await fs.writeFile(path.join(root, 'bad.tsx'), Buffer.from([0xff]));
  const result = (await handlers.lint({ paths: ['large.tsx', 'bad.tsx'] })).structuredContent;
  assert.equal(result.ok, true);
  assert.equal(result.data.coverage.limitFailures, 1);
  assert.deepEqual(result.data.checkedFiles, []);
  assert.deepEqual(result.data.diagnostics.map(d => d.code).sort(), ['WW_ENCODING', 'WW_LIMIT']);
});
test('supplied labels never read disk and cancellation never returns a clean result', async t => {
  const { root, handlers } = await fixture(t);
  await fs.rm(root, { recursive: true });
  assert.equal((await handlers.lint({ files: [{ path: '../missing.tsx', content: source }] })).structuredContent.ok, true);
  const cancelled = new AbortController();
  cancelled.abort();
  const result = await handlers.lint({ files: [], }, { signal: cancelled.signal });
  assert.equal(result.structuredContent.diagnostics[0].code, 'WW_CANCELLED');
});

test('a canonical root replaced by a symlink cannot expand the session scope', async t => {
  const { root, parent, handlers } = await fixture(t);
  await fs.rename(root, path.join(parent, 'original'));
  await fs.symlink(parent, root);
  const result = await handlers.lint({ paths: ['outside.tsx'] });
  assert.equal(result.structuredContent.ok, false);
  assert.equal(result.structuredContent.diagnostics[0].code, 'WW_PATH');
});
test('disk cancellation interrupts scoped loading', async t => {
  const { root, handlers } = await fixture(t);
  for (let i = 0; i < 20; i++) await fs.writeFile(path.join(root, `${i}.tsx`), ' '.repeat(65536));
  const cancellation = new AbortController();
  const pending = handlers.lint({ paths: Array.from({ length: 20 }, (_, i) => `${i}.tsx`) }, { signal: cancellation.signal });
  setImmediate(() => cancellation.abort());
  const result = await pending;
  assert.equal(result.structuredContent.ok, false);
  assert.equal(result.structuredContent.diagnostics[0].code, 'WW_CANCELLED');
});
test('disk reads honor ignore policy, deduplicate paths and accept exact byte limit', async t => {
  const { root, handlers } = await fixture(t);
  await fs.writeFile(path.join(root, '.gitignore'), 'ignored.tsx\n');
  await fs.writeFile(path.join(root, 'ignored.tsx'), source);
  await fs.writeFile(path.join(root, 'boundary.tsx'), ' '.repeat(1048576));
  const result = await handlers.lint({ paths: ['App.tsx', 'App.tsx', 'ignored.tsx', 'boundary.tsx'] });
  assert.equal(result.structuredContent.ok, true);
  assert.deepEqual(result.structuredContent.data.checkedFiles, ['App.tsx', 'boundary.tsx']);
  assert.equal(result.structuredContent.data.coverage.limitFailures, 0);
});
test('combined source and loader diagnostics remain bounded without losing limit coverage', async t => {
  const { root, handlers } = await fixture(t);
  await fs.writeFile(path.join(root, 'App.tsx'), `const App = () => <>${'<div className="dark:bg-accent" />'.repeat(1001)}</>;`);
  await fs.writeFile(path.join(root, 'large.tsx'), ' '.repeat(1048577));
  const result = (await handlers.lint({ paths: ['App.tsx', 'large.tsx'] })).structuredContent;
  assert.equal(result.ok, true);
  assert.equal(result.data.diagnostics.length, 1000);
  assert.ok(result.data.diagnostics.some(d => d.code === 'WW_TRUNCATED'));
  assert.equal(result.data.coverage.limitFailures, 1);
});
