import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readProjectFiles } from '../src/project-files.mjs';

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf scan ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const write = async (file, text = 'const x = <div className="p-md" />;') => {
    await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await fs.writeFile(path.join(root, file), text);
  };
  return { root, write };
}

test('scanner respects root and nested ignore rules, negations, hard excludes and explicit generated output', async t => {
  const { root, write } = await fixture(t);
  await write('.gitignore', 'ignored/\n*.generated.tsx\n!keep.generated.tsx\n');
  await write('src/.ignore', '/local.tsx\n');
  await write('.werewolfignore', 'custom.tsx\n');
  for (const file of ['src/App.tsx', 'a.css', 'keep.generated.tsx', 'ignored/a.tsx', 'node_modules/a.tsx',
    '.git/a.tsx', 'dist/a.tsx', '.next/a.tsx', 'src/local.tsx', 'src/other.generated.tsx', 'custom.tsx', 'generated/theme.css', 'README.md']) await write(file);
  const result = await readProjectFiles({ root, exclude: ['generated/theme.css'] });
  assert.deepEqual(result.files.map(file => file.path), ['a.css', 'keep.generated.tsx', 'src/App.tsx']);
  assert.equal(result.diagnostics.length, 0);
  assert.ok(result.files.every(file => Buffer.isBuffer(file.bytes)));
  const selected = await readProjectFiles({ root, paths: ['src', 'src/App.tsx', './src/App.tsx'], exclude: ['generated/theme.css'] });
  assert.deepEqual(selected.files.map(file => file.path), ['src/App.tsx']);
  assert.deepEqual((await readProjectFiles({ root, paths: ['ignored'] })).files, []);
});

test('scanner rejects traversal, absolute paths, missing paths and unsupported explicit files', async t => {
  const { root, write } = await fixture(t);
  await write('readme.md');
  for (const selection of ['../escape.tsx', '/tmp/a.tsx', 'src/../a.tsx', 'missing.tsx', 'readme.md']) {
    await assert.rejects(readProjectFiles({ root, paths: [selection] }), { code: 'WW_PATH' });
  }
});

test('scanner discloses skipped symlinks and never reads through explicit symlink ancestors', async t => {
  const { root, write } = await fixture(t);
  const outside = await fixture(t);
  await outside.write('a.tsx');
  await write('a.tsx');
  await fs.symlink(outside.root, path.join(root, 'linked'));
  await fs.symlink('a.tsx', path.join(root, 'alias.tsx'));
  const result = await readProjectFiles({ root });
  assert.deepEqual(result.files.map(file => file.path), ['a.tsx']);
  assert.equal(result.skippedFiles.length, 2);
  for (const selection of ['linked/a.tsx', 'linked', 'alias.tsx']) await assert.rejects(readProjectFiles({ root, paths: [selection] }), { code: 'WW_PATH' });
});

test('scanner reports oversized files before opening them and bounds eligible file count', async t => {
  const { root, write } = await fixture(t);
  await write('huge.tsx', ' '.repeat(1048577));
  let openedHuge = false;
  const io = { ...fs, open: async (...args) => { if (args[0].endsWith('huge.tsx')) openedHuge = true; return fs.open(...args); } };
  const huge = await readProjectFiles({ root }, { fs: io });
  assert.equal(openedHuge, false);
  assert.equal(huge.coverage.limitFailures, 1);
  assert.equal(huge.diagnostics[0].code, 'WW_LIMIT');
  await fs.unlink(path.join(root, 'huge.tsx'));
  for (let index = 0; index < 501; index++) await write(`f${String(index).padStart(3, '0')}.tsx`);
  const result = await readProjectFiles({ root });
  assert.equal(result.files.length, 500);
  assert.equal(result.diagnostics[0].code, 'WW_LIMIT');
  assert.equal(result.coverage.limitFailures, 1);
});

test('scanner cancellation stops further reads and invalid UTF-8 never becomes fixable source', async t => {
  const { root, write } = await fixture(t);
  await write('a.tsx');
  await write('b.tsx');
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(readProjectFiles({ root, signal: controller.signal }), { code: 'WW_CANCELLED', exitCode: 130 });
  await write('a.tsx', Buffer.from([0xff, 0x61]));
  const result = await readProjectFiles({ root });
  assert.deepEqual(result.files.map(file => file.path), ['b.tsx']);
  assert.equal(result.diagnostics[0].code, 'WW_ENCODING');
});

test('scanner bounds directory traversal even when directories contain no eligible source', async t => {
  const { root } = await fixture(t);
  for (let index = 0; index < 500; index++) await fs.mkdir(path.join(root, `d${String(index).padStart(3, '0')}`));
  const result = await readProjectFiles({ root });
  assert.equal(result.coverage.limitFailures, 1);
  assert.match(result.diagnostics[0].message, /500 directories/);
});
