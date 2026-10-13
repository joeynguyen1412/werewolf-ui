import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import { runCli } from '../src/run.mjs';
import { openUrl } from '../src/open-url.mjs';
import { processIo } from '../src/process-io.mjs';
import { createCore } from '../../core/src/index.mjs';

const dataUrl = new URL('../../core/data/manifest.json', import.meta.url);
const core = await createCore({ dataUrl });
const { siteUrl } = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
const streams = () => {
  const output = { stdout: '', stderr: '' };
  return { output, stdout: { write: chunk => { output.stdout += chunk; } }, stderr: { write: chunk => { output.stderr += chunk; } } };
};

test('docs JSON returns a known component URL without opening a browser', async () => {
  let opened = false;
  const result = await runCli(['docs', 'button', '--json'], { cwd: process.cwd(), core, isTTY: true, openUrl: async () => { opened = true; } });
  assert.equal(result.exitCode, 0);
  assert.match(result.result.data.url, /\/components\/button$/);
  assert.deepEqual(result.result.data, { url: `${siteUrl}/components/button`, opened: false });
  assert.deepEqual(result.result.diagnostics, []);
  assert.equal(opened, false);
});

test('docs without a name points at installation and needs no consumer project', async () => {
  const result = await runCli(['docs', '--yes', '--json'], { cwd: '/werewolf/missing-consumer', core });
  assert.equal(result.exitCode, 0);
  assert.equal(result.result.data.url, `${siteUrl}/docs/installation`);
});

test('non-TTY human output prints only the URL and does not open it', async () => {
  const io = streams();
  let opened = false;
  const result = await runCli(['docs', 'dialog'], { core, isTTY: false, openUrl: async () => { opened = true; }, ...io });
  assert.equal(result.exitCode, 0);
  assert.equal(io.output.stdout, `${siteUrl}/components/dialog\n`);
  assert.equal(io.output.stderr, '');
  assert.equal(opened, false);
});

test('interactive human mode opens the URL through the injected adapter', async () => {
  const io = streams();
  const calls = [];
  const result = await runCli(['docs', 'dialog'], { core, isTTY: true, openUrl: async url => { calls.push(url); }, ...io });
  assert.equal(result.exitCode, 0);
  assert.deepEqual(calls, [`${siteUrl}/components/dialog`]);
  assert.deepEqual(result.result.data, { url: `${siteUrl}/components/dialog`, opened: true });
  assert.equal(io.output.stdout, `${siteUrl}/components/dialog\n`);
});

test('a browser-open failure keeps the URL, reports opened false and warns on stderr', async () => {
  const io = streams();
  const result = await runCli(['docs'], { core, isTTY: true, openUrl: async () => { throw new Error('no handler'); }, ...io });
  assert.equal(result.exitCode, 0);
  assert.equal(result.result.ok, true);
  assert.deepEqual(result.result.data, { url: `${siteUrl}/docs/installation`, opened: false });
  assert.equal(result.result.diagnostics.length, 1);
  assert.equal(result.result.diagnostics[0].code, 'WW_OPEN');
  assert.equal(result.result.diagnostics[0].severity, 'warning');
  assert.equal(io.output.stdout, `${siteUrl}/docs/installation\n`);
  assert.match(io.output.stderr, /^WW_OPEN: .*no handler/);
});

test('interactive mode without an adapter only returns the URL', async () => {
  const result = await runCli(['docs', 'button'], { core, isTTY: true });
  assert.deepEqual(result.result.data, { url: `${siteUrl}/components/button`, opened: false });
});

for (const name of ['missing-component', 'utils', 'tokens', 'Button']) {
  test(`unknown component ${name} fails with exit 2 before opening`, async () => {
    let opened = false;
    const result = await runCli(['docs', name, '--json'], { core, isTTY: true, openUrl: async () => { opened = true; } });
    assert.equal(result.exitCode, 2);
    assert.equal(result.result.ok, false);
    assert.equal(result.result.diagnostics[0].code, 'WW_COMPONENT');
    assert.equal(opened, false);
  });
}

for (const args of [['button', 'dialog'], ['--cwd', '.'], ['--fix'], ['--open'], ['-x']]) {
  test(`docs rejects invalid arguments: ${args.join(' ')}`, async () => {
    const result = await runCli(['docs', ...args, '--json'], { core });
    assert.equal(result.exitCode, 2);
    assert.equal(result.result.diagnostics[0].code, 'WW_ARGUMENT');
  });
}

test('missing package assets fail with exit 1 instead of a guessed URL', async () => {
  const result = await runCli(['docs', 'button', '--json'], { dataUrl: new URL('file:///werewolf/missing/manifest.json') });
  assert.equal(result.exitCode, 1);
  assert.equal(result.result.diagnostics[0].code, 'WW_ASSETS');
});

function fakeSpawn(outcome) {
  const calls = [];
  const spawn = (command, args, options) => {
    calls.push({ command, args, options });
    const child = new EventEmitter();
    child.unref = () => { child.unrefed = true; };
    calls.at(-1).child = child;
    queueMicrotask(() => outcome(child));
    return child;
  };
  return { calls, spawn };
}
const executableOnly = allowed => async candidate => {
  if (!allowed.includes(candidate)) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
};
const opened = child => child.emit('exit', 0, null);

for (const [platform, env, command, args, detached] of [
  ['darwin', {}, '/usr/bin/open', url => [url], true],
  ['linux', { PATH: '/usr/bin' }, '/usr/bin/xdg-open', url => [url], true],
  ['freebsd', { PATH: '/usr/local/bin' }, '/usr/local/bin/xdg-open', url => [url], true],
  ['win32', { SystemRoot: 'D:\\Win' }, 'D:\\Win\\System32\\rundll32.exe', url => ['url.dll,FileProtocolHandler', url], false],
]) {
  test(`openUrl runs the absolute ${platform} opener with an argument array and no shell`, async () => {
    const url = `${siteUrl}/components/button`;
    const { calls, spawn } = fakeSpawn(opened);
    await openUrl(url, { platform, env, spawn, access: executableOnly([command]) });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, command);
    assert.deepEqual(calls[0].args, args(url));
    assert.notEqual(calls[0].options.shell, true);
    assert.equal(calls[0].options.stdio, 'ignore');
    assert.equal(calls[0].options.detached, detached);
  });
}

test('xdg-open lookup skips relative PATH entries and package bin folders', async () => {
  const checked = [];
  const access = async candidate => {
    checked.push(candidate);
    if (!['/app/node_modules/.bin/xdg-open', '/usr/bin/xdg-open'].includes(candidate)) throw new Error('ENOENT');
  };
  const { calls, spawn } = fakeSpawn(opened);
  const env = { PATH: ['node_modules/.bin', '.', '/app/node_modules/.bin', '', '/opt/empty', '/usr/bin'].join(':') };
  await openUrl(`${siteUrl}/docs/installation`, { platform: 'linux', env, spawn, access });
  assert.equal(calls[0].command, '/usr/bin/xdg-open');
  assert.deepEqual(checked, ['/opt/empty/xdg-open', '/usr/bin/xdg-open']);
  const missing = fakeSpawn(opened);
  await assert.rejects(openUrl(`${siteUrl}/docs/installation`, { platform: 'linux', env: { PATH: '/opt/empty' }, spawn: missing.spawn, access }), /xdg-open was not found/);
  assert.equal(missing.calls.length, 0);
});

test('openUrl spawns the parsed URL it validated', async () => {
  const { calls, spawn } = fakeSpawn(opened);
  await openUrl('HTTPS://Werewolf-UI.vercel.app/components/button', { platform: 'darwin', spawn });
  assert.deepEqual(calls[0].args, ['https://werewolf-ui.vercel.app/components/button']);
});

test('openUrl rejects non-web URLs before spawning', async () => {
  const { calls, spawn } = fakeSpawn(opened);
  for (const url of ['file:///etc/passwd', 'javascript:alert(1)', 'not a url']) {
    await assert.rejects(openUrl(url, { platform: 'darwin', spawn }));
  }
  assert.equal(calls.length, 0);
});

test('openUrl reports spawn errors, non-zero exits, signals and deadlines as failures', async () => {
  const url = `${siteUrl}/docs/installation`;
  const linux = { platform: 'linux', env: { PATH: '/usr/bin' }, access: executableOnly(['/usr/bin/xdg-open']) };
  await assert.rejects(openUrl(url, { ...linux, spawn: fakeSpawn(child => child.emit('error', Object.assign(new Error('spawn xdg-open EACCES'), { code: 'EACCES' }))).spawn }), /EACCES/);
  await assert.rejects(openUrl(url, { ...linux, spawn: fakeSpawn(child => child.emit('exit', 3, null)).spawn }), /exited with 3/);
  await assert.rejects(openUrl(url, { ...linux, spawn: fakeSpawn(child => child.emit('exit', null, 'SIGTERM')).spawn }), /SIGTERM/);
  const stuck = fakeSpawn(() => {});
  await assert.rejects(openUrl(url, { ...linux, spawn: stuck.spawn, timeout: 20 }), /did not exit within 20 ms; the browser may still open/);
  assert.equal(stuck.calls[0].child.unrefed, true);
});

test('a non-Error rejection from the opener still keeps exit 0 with a WW_OPEN warning', async () => {
  const result = await runCli(['docs'], { core, isTTY: true, openUrl: async () => { throw 'boom'; } });
  assert.equal(result.exitCode, 0);
  assert.equal(result.result.data.opened, false);
  assert.match(result.result.diagnostics[0].message, /boom/);
});

test('the installed binary passes the browser opener and terminal detection to the CLI', () => {
  const stream = isTTY => ({ isTTY, write() {} });
  const fakeProcess = (stdin, stderr) => ({ cwd: () => '/app', stdin: stream(stdin), stdout: stream(false), stderr: stream(stderr) });
  const signal = new AbortController().signal;
  const io = processIo(fakeProcess(true, true), { version: '9.9.9', signal });
  assert.equal(io.openUrl, openUrl);
  assert.equal(io.isTTY, true);
  assert.equal(io.cwd, '/app');
  assert.equal(io.version, '9.9.9');
  assert.equal(io.signal, signal);
  assert.equal(processIo(fakeProcess(true, false), {}).isTTY, false);
  assert.equal(processIo(fakeProcess(false, true), {}).isTTY, false);
});
