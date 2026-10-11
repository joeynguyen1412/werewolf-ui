import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { resolveProjectPath } from '../src/path-policy.mjs';

async function sandbox(t) {
  const parent = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-path-')));
  t.after(() => fs.rm(parent, { recursive: true, force: true }));
  const root = path.join(parent, 'app');
  const outside = path.join(parent, 'app-other');
  await fs.mkdir(root);
  await fs.mkdir(outside);
  return { root, outside };
}

test('new and existing targets reject symlink ancestors outside root', async t => {
  const { root, outside } = await sandbox(t);
  await fs.writeFile(path.join(outside, 'existing'), 'outside');
  await fs.symlink(outside, path.join(root, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
  for (const [relativePath, mustExist] of [['escape/new/deep/file', false], ['escape/existing', true]]) {
    await assert.rejects(resolveProjectPath({ root, relativePath, mustExist }), { code: 'WW_PATH', exitCode: 2 });
  }
});

for (const relativePath of ['/etc/file', '../file', 'src/../file', 'C:\\outside\\file', 'C:file', '\\\\server\\share', '\\rooted', 'src/\0file', '', '.', 'src//file']) {
  test(`invalid relative path ${JSON.stringify(relativePath)} is rejected`, async t => {
    const { root } = await sandbox(t);
    await assert.rejects(resolveProjectPath({ root, relativePath, mustExist: false }), { code: 'WW_PATH' });
  });
}

test('read targets must exist, new targets may have missing ancestors', async t => {
  const { root } = await sandbox(t);
  assert.equal(await resolveProjectPath({ root, relativePath: 'new/deep/file', mustExist: false }), path.join(root, 'new/deep/file'));
  await assert.rejects(resolveProjectPath({ root, relativePath: 'new/deep/file', mustExist: true }), { code: 'WW_PATH' });
  await fs.writeFile(path.join(root, 'file'), 'data');
  assert.equal(await resolveProjectPath({ root, relativePath: 'file', mustExist: true }), path.join(root, 'file'));
  await assert.rejects(resolveProjectPath({ root, relativePath: 'file/child', mustExist: false }), { code: 'WW_PATH' });
});

test('in-root symlinks and a symlink root are supported but dangling links fail', async t => {
  const { root } = await sandbox(t);
  await fs.mkdir(path.join(root, 'real'));
  await fs.symlink(path.join(root, 'real'), path.join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir');
  await fs.symlink(root, path.join(root, '../root-link'), process.platform === 'win32' ? 'junction' : 'dir');
  const result = await resolveProjectPath({ root: path.join(root, '../root-link'), relativePath: 'link/new', mustExist: false });
  assert.equal(result, path.join(root, 'link/new'));
  await fs.symlink(path.join(root, 'absent'), path.join(root, 'dangling'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(resolveProjectPath({ root, relativePath: 'dangling/child', mustExist: false }), { code: 'WW_PATH' });
});
