import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { applyWritePlan } from '../src/write-plan.mjs';

const entry = (file, before, after, ownership = 'generated') => ({
  path: file, before: before === null ? null : Buffer.from(before), after: Buffer.from(after), ownership,
});
const apply = (app, files, options = {}, adapter) => applyWritePlan({ project: { root: app.root }, plan: { files, conflicts: [], ...options } }, adapter);

test('writes exact bytes, skips equal entries and preserves existing modes', async t => {
  const app = await consumer(t);
  await app.write('first.txt', 'original');
  await fs.chmod(path.join(app.root, 'first.txt'), 0o640);
  const files = [entry('first.txt', 'original', '\uFEFFchanged\r\n'), entry('new/second.txt', null, 'new'), entry('src/index.css', '@import "tailwindcss";\n', '@import "tailwindcss";\n')];
  assert.deepEqual(await apply(app, files), { changedFiles: ['first.txt', 'new/second.txt'], skippedFiles: ['src/index.css'] });
  assert.equal(await app.read('first.txt'), '\uFEFFchanged\r\n');
  assert.equal((await fs.stat(path.join(app.root, 'first.txt'))).mode & 0o777, 0o640);
});

test('failed second rename restores originals, removes new files and staging directories', async t => {
  const app = await consumer(t);
  await app.write('first.txt', 'original');
  const files = [entry('first.txt', 'original', 'replacement'), entry('new/second.txt', null, 'new')];
  let commits = 0;
  const adapter = { fs: { ...fs, rename: async (from, to) => {
    if (from.endsWith('.stage') && ++commits === 2) throw new Error('injected second rename failure');
    return fs.rename(from, to);
  } } };
  await assert.rejects(apply(app, files, {}, adapter), { code: 'WW_WRITE' });
  assert.equal(await app.read('first.txt'), 'original');
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
  assert.ok(!(await fs.readdir(app.root)).some(name => name.includes('.werewolf-')));
});

test('rollback removes a newly committed file', async t => {
  const app = await consumer(t);
  let commits = 0;
  await assert.rejects(apply(app, [entry('new/first', null, 'a'), entry('new/second', null, 'b')], {}, {
    fs: { ...fs, rename: async (from, to) => {
      if (from.endsWith('.stage') && ++commits === 2) throw new Error('rename failure');
      return fs.rename(from, to);
    } },
  }), { code: 'WW_WRITE' });
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
});

test('changed bytes between planning and apply reject before any mutation', async t => {
  const app = await consumer(t);
  await app.write('existing', 'user edit');
  await assert.rejects(apply(app, [entry('new/file', null, 'new'), entry('existing', 'old', 'replacement')]), { code: 'WW_CONFLICT' });
  assert.equal(await app.read('existing'), 'user edit');
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
});

test('bytes changed during staging are checked again before the first commit', async t => {
  const app = await consumer(t);
  await app.write('existing', 'old');
  let staged = false;
  const adapter = { fs: { ...fs, open: async (...args) => {
    const handle = await fs.open(...args);
    if (!staged) { staged = true; await app.write('existing', 'user edit'); }
    return handle;
  } } };
  await assert.rejects(apply(app, [entry('new/file', null, 'new'), entry('existing', 'old', 'replacement')], {}, adapter), { code: 'WW_CONFLICT' });
  assert.equal(await app.read('existing'), 'user edit');
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
});

test('skipped entries remain read guards', async t => {
  const app = await consumer(t);
  await app.write('seed', 'edited');
  await assert.rejects(apply(app, [entry('new', null, 'output'), entry('seed', 'original', 'original')]), { code: 'WW_CONFLICT' });
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
});

test('all paths are preflighted before creating directories', async t => {
  const app = await consumer(t);
  const outside = await consumer(t);
  await fs.symlink(outside.root, path.join(app.root, 'escape'), 'dir');
  await assert.rejects(apply(app, [entry('new/file', null, 'new'), entry('escape/file', null, 'escape')]), { code: 'WW_PATH' });
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
  await assert.rejects(fs.access(path.join(outside.root, 'file')), { code: 'ENOENT' });
});

test('preflights conflicts and only explicitly selected generated/component files can be overwritten', async t => {
  const app = await consumer(t);
  const files = [entry('new/file', null, 'new')];
  const plan = { files, conflicts: [{ path: 'new/file', message: 'Conflict' }] };
  await assert.rejects(applyWritePlan({ project: { root: app.root }, plan }), { code: 'WW_CONFLICT' });
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
  assert.deepEqual((await applyWritePlan({ project: { root: app.root }, plan, overwrite: ['new/file'] })).changedFiles, ['new/file']);
  const blockPlan = { files: [entry('AGENTS.md', null, 'rules', 'user-managed-block')], conflicts: [{ path: 'AGENTS.md', message: 'Malformed markers' }] };
  await assert.rejects(applyWritePlan({ project: { root: app.root }, plan: blockPlan, overwrite: ['AGENTS.md'] }), { code: 'WW_CONFLICT' });
});

test('duplicate and ancestor targets fail before mutation', async t => {
  const app = await consumer(t);
  for (const files of [[entry('same', null, 'a'), entry('same', null, 'b')], [entry('parent', null, 'a'), entry('parent/child', null, 'b')]]) {
    await assert.rejects(apply(app, files), { code: 'WW_WRITE_PLAN' });
  }
});

test('read guards changed after the first commit trigger rollback', async t => {
  const app = await consumer(t);
  await app.write('seed', 'original seed');
  let renamed = false;
  await assert.rejects(apply(app, [entry('new/a', null, 'a'), entry('new/b', null, 'b'), entry('seed', 'original seed', 'original seed')], {}, {
    fs: { ...fs, rename: async (from, to) => {
      await fs.rename(from, to);
      if (!renamed && from.endsWith('.stage')) { renamed = true; await app.write('seed', 'edited seed'); }
    } },
  }), { code: 'WW_CONFLICT' });
  assert.equal(await app.read('seed'), 'edited seed');
  await assert.rejects(fs.access(path.join(app.root, 'new')), { code: 'ENOENT' });
});

test('final symlinks are rejected even within the project', async t => {
  const app = await consumer(t);
  await app.write('real', 'original');
  await fs.symlink('real', path.join(app.root, 'link'));
  await assert.rejects(apply(app, [entry('link', 'original', 'replacement')]), { code: 'WW_PATH' });
  assert.equal(await app.read('real'), 'original');
  assert.ok((await fs.lstat(path.join(app.root, 'link'))).isSymbolicLink());
});

test('physical targets through different directory aliases cannot collide', async t => {
  const app = await consumer(t);
  await fs.mkdir(path.join(app.root, 'real'));
  await fs.symlink('real', path.join(app.root, 'link'), 'dir');
  await assert.rejects(apply(app, [entry('real/file', null, 'a'), entry('link/file', null, 'b')]), { code: 'WW_WRITE_PLAN' });
});

test('rollback failure retains a recoverable backup and reports it', async t => {
  const app = await consumer(t);
  await app.write('first', 'original');
  let count = 0;
  await assert.rejects(apply(app, [entry('first', 'original', 'changed'), entry('second', null, 'new')], {}, {
    fs: { ...fs, rename: async (from, to) => {
      if (++count >= 2) throw new Error('rename unavailable');
      return fs.rename(from, to);
    } },
  }), asyncError => {
    assert.equal(asyncError.code, 'WW_WRITE');
    assert.equal(asyncError.details.rollbackFailures.length, 1);
    t.after(() => fs.rm(asyncError.details.rollbackFailures[0].backup, { force: true }));
    return true;
  });
  const backup = (await fs.readdir(app.root)).find(name => name.endsWith('.backup'));
  assert.equal(await app.read(backup), 'original');
});

test('staging failure preserves destinations and removes temporary files', async t => {
  const app = await consumer(t);
  await app.write('first', 'original');
  let opens = 0;
  await assert.rejects(apply(app, [entry('first', 'original', 'new')], {}, {
    fs: { ...fs, open: async (...args) => {
      if (++opens === 2) throw new Error('disk full');
      return fs.open(...args);
    } },
  }), { code: 'WW_WRITE' });
  assert.equal(await app.read('first'), 'original');
  assert.ok(!(await fs.readdir(app.root)).some(name => name.includes('.werewolf-')));
});
