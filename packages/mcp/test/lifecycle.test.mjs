import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { EventEmitter, once } from 'node:events';
import { createCore } from '../../core/src/index.mjs';
import { startStdio } from '../src/start-stdio.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const initialize = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'werewolf-test', version: '1' } } };
async function fixture(t, overrides = {}) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-life-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const stdin = new PassThrough(), stdout = new PassThrough(), stderr = new PassThrough(), signals = new EventEmitter();
  const messages = [];
  let buffered = '', errors = '';
  stdout.on('data', chunk => { buffered += chunk; let index;
    while ((index = buffered.indexOf('\n')) !== -1) { messages.push(JSON.parse(buffered.slice(0, index))); buffered = buffered.slice(index + 1); } });
  stderr.on('data', chunk => { errors += chunk; });
  const handle = await startStdio({ core, projectRoot: root, stdin, stdout, stderr, signals, ...overrides });
  t.after(() => handle.close());
  const send = message => stdin.write(JSON.stringify(message) + '\n');
  send(initialize);
  while (!messages.some(message => message.id === 1)) await once(stdout, 'data');
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  return { ...handle, root, stdin, stdout, stderr, signals, messages, send, errors: () => errors };
}

test('EOF waits for an asynchronous tool response and removes signal listeners', { timeout: 10000 }, async t => {
  const delayed = { ...core, lint: async args => { await new Promise(resolve => setTimeout(resolve, 30)); return core.lint(args); } };
  const f = await fixture(t, { core: delayed });
  f.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lint', arguments: { files: [] } } });
  f.stdin.end();
  assert.equal(await f.closed, 0);
  assert.ok(f.messages.some(message => message.id === 2 && message.result.structuredContent.ok));
  assert.equal(f.signals.listenerCount('SIGINT'), 0);
  assert.equal(f.signals.listenerCount('SIGTERM'), 0);
  assert.equal(f.errors(), '');
});
test('EOF deadline aborts an unfinished tool instead of claiming success', { timeout: 10000 }, async t => {
  const f = await fixture(t, { core: { ...core, lint: () => new Promise(() => {}) } });
  f.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lint', arguments: { files: [] } } });
  f.stdin.end();
  assert.equal(await f.closed, 1);
  assert.ok(!f.messages.some(message => message.id === 2));
  assert.equal(f.signals.listenerCount('SIGTERM'), 0);
});
test('protocol cancellation suppresses a delayed result and subsequent requests work', { timeout: 10000 }, async t => {
  let release, enter;
  const entered = new Promise(resolve => { enter = resolve; });
  const delayed = { ...core, lint: async args => { enter(); await new Promise(resolve => { release = resolve; }); return core.lint(args); } };
  const f = await fixture(t, { core: delayed });
  f.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lint', arguments: { files: [] } } });
  await entered;
  f.send({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 2, reason: 'cancel test' } });
  await new Promise(resolve => setImmediate(resolve));
  release();
  f.send({ jsonrpc: '2.0', id: 3, method: 'ping' });
  while (!f.messages.some(message => message.id === 3)) await once(f.stdout, 'data');
  f.stdin.end();
  assert.equal(await f.closed, 0);
  assert.ok(!f.messages.some(message => message.id === 2));
});
test('startup canonicalizes a symlink root and rejects invalid roots before connecting', async t => {
  const f = await fixture(t);
  const alias = f.root + '-alias';
  await fs.symlink(f.root, alias);
  t.after(() => fs.rm(alias, { force: true }));
  const stdin = new PassThrough(), stdout = new PassThrough();
  const handle = await startStdio({ core, projectRoot: alias, stdin, stdout, stderr: new PassThrough(), signals: new EventEmitter() });
  t.after(() => handle.close());
  assert.equal(handle.projectRoot, await fs.realpath(f.root));
  await fs.unlink(alias);
  await fs.symlink(os.tmpdir(), alias);
  assert.equal(handle.projectRoot, await fs.realpath(f.root));
  for (const root of [undefined, '', path.join(f.root, 'missing')]) {
    await assert.rejects(startStdio({ core, projectRoot: root, stdin, stdout }), { code: 'WW_PATH' });
  }
});
test('signal aborts in-flight work and repeated close is harmless', { timeout: 10000 }, async t => {
  const f = await fixture(t, { core: { ...core, lint: () => new Promise(() => {}) } });
  f.send({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'lint', arguments: { files: [] } } });
  f.signals.emit('SIGTERM');
  assert.equal(await f.closed, 0);
  assert.equal(await f.close(), 0);
  assert.equal(f.stdin.destroyed, true);
});
test('a broken output stream shuts down without an unhandled error', { timeout: 10000 }, async t => {
  const f = await fixture(t);
  f.stdout.destroy(new Error('Broken pipe'));
  assert.equal(await f.closed, 1);
  assert.match(f.errors(), /WW_PROTOCOL/);
});
test('output backpressure has a shutdown deadline', { timeout: 10000 }, async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-backpressure-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const stdin = new PassThrough();
  const stdout = new Writable({ highWaterMark: 1, write(chunk, encoding, callback) {} });
  const handle = await startStdio({ core, projectRoot: directory, stdin, stdout, stderr: new PassThrough(), signals: new EventEmitter() });
  t.after(() => { stdout.destroy(); return handle.close(); });
  stdin.end(JSON.stringify(initialize) + '\n');
  assert.equal(await handle.closed, 1);
});
