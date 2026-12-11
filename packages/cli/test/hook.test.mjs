import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const FOOTER = 'Fix these before you hand the work back, or say why one is intentional.';

async function initApp(t, extraArgs = []) {
  const app = await consumer(t);
  const res = await runCli(['init', '--yes', '--json', ...extraArgs], { cwd: app.root, core, isTTY: false, env: {} });
  assert.equal(res.exitCode, 0, JSON.stringify(res.result));
  return app;
}

async function runHook(app, payload, io = {}) {
  let stdout = '';
  let stderr = '';
  const stdin = typeof payload === 'string'
    ? Readable.from([payload])
    : payload === null
      ? Readable.from([])
      : Readable.from([JSON.stringify(payload)]);
  const response = await runCli(['hook'], {
    cwd: app.root,
    core,
    stdin,
    stdout: { write: chunk => stdout += chunk },
    stderr: { write: chunk => stderr += chunk },
    ...io,
  });
  return { ...response, stdout, stderr };
}

test('Claude Code PostToolUse event reports WW_COLOR_LITERAL in hookSpecificOutput.additionalContext without modifying source', async t => {
  const app = await initApp(t, ['--agent', 'claude', '--hook']);
  const source = 'export function Badge() {\n  return <div style={{ color: "#ff0000" }}>Alert</div>;\n}\n';
  await app.write('src/Badge.tsx', source);

  const response = await runHook(app, {
    hook_event_name: 'PostToolUse',
    tool_name: 'Edit',
    tool_input: { file_path: path.join(app.root, 'src/Badge.tsx') },
    cwd: app.root,
  });

  assert.equal(response.exitCode, 0);
  assert.equal(response.stderr, '');
  const parsed = JSON.parse(response.stdout);
  assert.equal(parsed.hookSpecificOutput.hookEventName, 'PostToolUse');
  const context = parsed.hookSpecificOutput.additionalContext;
  assert.match(context, /src\/Badge\.tsx:2:\d+ WW_COLOR_LITERAL:/);
  assert.ok(context.endsWith(FOOTER));
  assert.equal(await app.read('src/Badge.tsx'), source);
});

test('Cursor postToolUse event reports findings in additional_context and supports workspace_roots', async t => {
  const app = await initApp(t, ['--agent', 'cursor', '--hook']);
  const source = 'export function Card() {\n  return <div className="bg-red-500">Hi</div>;\n}\n';
  await app.write('src/Card.tsx', source);

  const response = await runHook(app, {
    hook_event_name: 'postToolUse',
    cursor_version: '0.50.0',
    workspace_roots: [app.root],
    tool_name: 'Write',
    tool_input: JSON.stringify({ file_path: 'src/Card.tsx' }),
  });

  assert.equal(response.exitCode, 0);
  assert.equal(response.stderr, '');
  const parsed = JSON.parse(response.stdout);
  assert.equal(parsed.hookSpecificOutput, undefined);
  assert.match(parsed.additional_context, /src\/Card\.tsx:2:\d+ WW_CLASS_REMOVED:/);
  assert.ok(parsed.additional_context.endsWith(FOOTER));
  assert.equal(await app.read('src/Card.tsx'), source);
});

test('clean file, non-source file, ignored file, and generated stylesheet produce no output', async t => {
  const app = await initApp(t);
  await app.write('src/Clean.tsx', 'export function Clean() {\n  return <div className="bg-background-surface text-text-primary">Ok</div>;\n}\n');
  await app.write('README.md', '# Notes\ncolor: #ff0000\n');
  await app.write('.werewolfignore', 'src/ignored.tsx\n');
  await app.write('src/ignored.tsx', 'export const x = <div style={{ color: "#ff0000" }} />;\n');

  for (const file of ['src/Clean.tsx', 'README.md', 'src/ignored.tsx', 'styles/werewolf.css']) {
    const response = await runHook(app, {
      hook_event_name: 'PostToolUse',
      tool_name: 'Edit',
      tool_input: { file_path: path.join(app.root, file) },
      cwd: app.root,
    });
    assert.equal(response.exitCode, 0, file);
    assert.equal(response.stdout, '', file);
    assert.equal(response.stderr, '', file);
  }
});

test('malformed stdin, missing file, outside path, uninitialized project, and lint crash exit 0 with no stdout', async t => {
  const app = await initApp(t);
  const badSource = 'export const x = <div style={{ color: "#ff0000" }} />;\n';
  await app.write('src/Bad.tsx', badSource);

  for (const payload of ['not json {', '', null, '[]', { hook_event_name: 'PostToolUse', tool_input: {} }]) {
    const response = await runHook(app, payload);
    assert.equal(response.exitCode, 0);
    assert.equal(response.stdout, '');
  }

  const missing = await runHook(app, {
    hook_event_name: 'PostToolUse',
    tool_input: { file_path: path.join(app.root, 'src/DoesNotExist.tsx') },
    cwd: app.root,
  });
  assert.equal(missing.exitCode, 0);
  assert.equal(missing.stdout, '');

  const outside = await runHook(app, {
    hook_event_name: 'PostToolUse',
    tool_input: { file_path: path.resolve(app.root, '../outside.tsx') },
    cwd: app.root,
  });
  assert.equal(outside.exitCode, 0);
  assert.equal(outside.stdout, '');

  const crashed = await runHook(app, {
    hook_event_name: 'PostToolUse',
    tool_input: { file_path: path.join(app.root, 'src/Bad.tsx') },
    cwd: app.root,
  }, {
    core: { ...core, lint: async () => { throw new Error('boom'); } },
  });
  assert.equal(crashed.exitCode, 0);
  assert.equal(crashed.stdout, '');

  const uninitialized = await consumer(t);
  await uninitialized.write('src/Bad.tsx', badSource);
  const uninitRes = await runHook(uninitialized, {
    hook_event_name: 'PostToolUse',
    tool_input: { file_path: path.join(uninitialized.root, 'src/Bad.tsx') },
    cwd: uninitialized.root,
  });
  assert.equal(uninitRes.exitCode, 0);
  assert.equal(uninitRes.stdout, '');
});
