import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runProcess } from '../consumers/process.mjs';

test('consumer runner preserves argument boundaries and captures nonzero process results', async () => {
  const result = await runProcess(process.execPath,
    ['-e', 'process.stdout.write(process.argv[1]); process.stderr.write("diagnostic"); process.exit(7)', 'spaces & literal'],
    { cwd: process.cwd() });
  assert.equal(result.code, 7);
  assert.equal(result.stdout, 'spaces & literal');
  assert.equal(result.stderr, 'diagnostic');
});

test('consumer runner rejects a missing executable', async () => {
  await assert.rejects(runProcess(path.join(os.tmpdir(), 'missing-werewolf-command'), [], { cwd: process.cwd() }), { code: 'ENOENT' });
});

test('consumer runner terminates a hung process at its deadline', async () => {
  await assert.rejects(runProcess(process.execPath, ['-e', 'process.stderr.write("before deadline"); setInterval(() => {}, 1000)'],
    { cwd: process.cwd(), timeout: 1000 }), error => {
    assert.match(error.message, /deadline/);
    assert.equal(error.processResult.stderr, 'before deadline');
    return true;
  });
});

test('consumer runner bounds retained output', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf process '));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await assert.rejects(runProcess(process.execPath, ['-e', 'process.stdout.write("x".repeat(10000))'],
    { cwd: root, maxBytes: 1024 }), error => {
    assert.match(error.message, /output limit/);
    assert.equal(Buffer.byteLength(error.processResult.stdout), 1024);
    return true;
  });
});

test('consumer deadline returns even when an exited launcher leaves inherited pipes open', { timeout: 15000 }, async t => {
  // Windows kills a non-detached descendant with its launcher, which would release the pipes before the deadline.
  const script = 'const {spawn} = require("node:child_process"); const child = spawn(process.execPath,["-e","setInterval(() => {}, 30000)"],{stdio:["ignore",1,2],detached:process.platform==="win32"}); console.log(child.pid); child.unref();';
  await assert.rejects(runProcess(process.execPath, ['-e', script], { cwd: process.cwd(), timeout: 4000 }), error => {
    const pid = Number(error.processResult.stdout.trim().split("\n").pop());
    assert.ok(Number.isInteger(pid) && pid > 0);
    t.after(() => {
      try { process.kill(pid, 'SIGKILL'); }
      catch (error) { if (error.code !== 'ESRCH') throw error; }
    });
    assert.match(error.message, /deadline/);
    if (process.platform === 'win32') assert.match(error.cleanupError, /termination/);
    return true;
  });
});
