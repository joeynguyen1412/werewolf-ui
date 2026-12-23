import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { runCli } from '../src/run.mjs';
import { checkUrl, isLoopback, renderCheck, FINDINGS, VIEWS, THEMES } from '../src/render-check.mjs';
import { fakeChromium } from './helpers/fake-browser.mjs';

const finding = { name: 'small-target', where: 'a "Home"', note: '120x20px, needs 24px' };

test('check needs one to five http or https URLs and no other option than --cwd', async () => {
  for (const [argv, code, exit] of [
    [['check'], 'WW_ARGUMENT', 2],
    [['check', '--fix', 'http://localhost:3000/'], 'WW_ARGUMENT', 2],
    [['check', 'ftp://localhost/'], 'WW_URL', 2],
    [['check', 'localhost:3000'], 'WW_URL', 2],
    [['check', ...Array.from({ length: 6 }, (_, i) => `http://localhost:${3000 + i}/`)], 'WW_ARGUMENT', 2],
  ]) {
    const { exitCode, result } = await runCli([...argv, '--json'], { chromium: fakeChromium() });
    assert.equal(result.diagnostics[0].code, code, argv.join(' '));
    assert.equal(exitCode, exit, argv.join(' '));
  }
});

test('check screenshots every page in both views and themes and turns findings into warnings', async () => {
  const chromium = fakeChromium({ findings: [finding] });
  const { exitCode, result } = await runCli(['check', 'http://localhost:3000/', 'http://localhost:3000/settings', '--json'], { chromium, env: {} });
  assert.equal(exitCode, 1);
  assert.equal(result.ok, false);
  assert.equal(result.data.pages.length, 2 * VIEWS.length * THEMES.length);
  assert.deepEqual(result.data.pages.map(p => `${p.view} ${p.theme}`).slice(0, 4), ['desktop dark', 'desktop light', 'phone dark', 'phone light']);
  for (const page of result.data.pages) {
    assert.equal(path.dirname(page.screenshot), result.data.screenshotsDir);
    await fs.access(page.screenshot);
  }
  assert.ok(result.data.screenshotsDir.startsWith(os.tmpdir()));
  assert.equal(result.diagnostics.length, 8);
  assert.deepEqual(result.diagnostics[0], { code: 'WW_RENDER', severity: 'warning',
    message: 'small-target: a "Home": 120x20px, needs 24px (http://localhost:3000/, desktop, dark)',
    details: { name: 'small-target', url: 'http://localhost:3000/', view: 'desktop', theme: 'dark', where: 'a "Home"' } });
  // Phones get touch and the phone width; desktops a mouse.
  assert.deepEqual(chromium.calls.contexts.map(c => [c.viewport.width, c.hasTouch, c.colorScheme]).slice(0, 4),
    [[1440, false, 'dark'], [1440, false, 'light'], [390, true, 'dark'], [390, true, 'light']]);
  assert.equal(chromium.calls.closed, 1);
});

test('a clean check exits 0 and prints the screenshot folder', async () => {
  const out = [], err = [];
  const io = { chromium: fakeChromium(), env: {}, stdout: { write: s => out.push(s) }, stderr: { write: s => err.push(s) } };
  const { exitCode, result } = await runCli(['check', 'https://example.com/'], io);
  assert.equal(exitCode, 0);
  assert.equal(result.ok, true);
  assert.match(out[0], /^Checked 4 view\(s\)\. Screenshots: .*werewolf-check-/);
  assert.equal(out[1], 'https://example.com/ desktop dark: no finding(s)\n');
  assert.deepEqual(err, []);
});

test('page errors are findings; a page that does not load and a browser that does not start are errors', async () => {
  const { result } = await runCli(['check', 'http://localhost:3000/', '--json'], { chromium: fakeChromium({ pageErrors: ['boom\nstack'] }), env: {} });
  assert.equal(result.diagnostics[0].details.name, 'page-error');
  assert.match(result.diagnostics[0].message, /^page-error: page: boom \(/);

  const down = await runCli(['check', 'http://localhost:3999/', '--json'], { chromium: fakeChromium({ failGoto: true }), env: {} });
  assert.equal(down.exitCode, 1);
  assert.equal(down.result.diagnostics[0].code, 'WW_PAGE');
  assert.match(down.result.diagnostics[0].message, /Is the app running\?$/);

  const chromium = fakeChromium({ failLaunch: true });
  const missing = await runCli(['check', 'http://localhost:3000/', '--json'], { chromium, env: {} });
  assert.equal(missing.result.diagnostics[0].code, 'WW_BROWSER');
  assert.match(missing.result.diagnostics[0].message, /npm i -D playwright-core/);
  // Without CHROME_PATH it tries the downloaded browser, then the installed Chrome; with it, only that path.
  assert.deepEqual(chromium.calls.launches, [{ headless: true }, { headless: true, channel: 'chrome' }]);
  const pinned = fakeChromium({ failLaunch: true });
  await runCli(['check', 'http://localhost:3000/', '--json'], { chromium: pinned, env: { CHROME_PATH: '/opt/chrome' } });
  assert.deepEqual(pinned.calls.launches, [{ headless: true, executablePath: '/opt/chrome' }]);
});

test('one load per view with reduced motion on reports what still moves', async () => {
  const chromium = fakeChromium({ moving: [{ where: 'div[data-slot=hero]', note: 'translate still animates with reduced motion on' }] });
  const { exitCode, result } = await runCli(['check', 'http://localhost:3000/', '--json'], { chromium, env: {} });
  assert.equal(exitCode, 1);
  assert.deepEqual(result.diagnostics.map(d => [d.details.name, d.details.view, d.details.theme]), [['reduced-motion', 'desktop', 'dark'], ['reduced-motion', 'phone', 'dark']]);
  assert.deepEqual(chromium.calls.media, [{ reducedMotion: 'reduce' }, { reducedMotion: 'reduce' }]);
  assert.deepEqual(chromium.calls.scripts, ['watchMotion', 'watchMotion']);
});

test('loopback only when asked: the MCP tool may open pages on this computer and nothing else', async () => {
  for (const url of ['http://localhost:3000/', 'http://127.0.0.1:5173/a', 'http://[::1]:8080/', 'http://app.localhost/'])
    assert.equal(isLoopback(checkUrl(url, { loopbackOnly: true })), true, url);
  for (const url of ['https://example.com/', 'http://10.0.0.2/', 'http://localhost.example.com/', 'http://169.254.169.254/'])
    assert.throws(() => checkUrl(url, { loopbackOnly: true }), error => error.code === 'WW_URL', url);
  assert.equal(checkUrl('https://example.com/').host, 'example.com');
  await assert.rejects(renderCheck({ urls: ['https://example.com/'], projectRoot: '.', loopbackOnly: true, chromium: fakeChromium() }),
    error => error.code === 'WW_URL');
  assert.deepEqual([...FINDINGS], ['overflow', 'small-target', 'heading-in-picture', 'hidden-text', 'near-tangent', 'reduced-motion', 'page-error']);
});

test('a loopback check stops when the loaded page or a subrequest leaves this computer', async () => {
  const escaped = fakeChromium({ finalUrl: 'https://example.com/stolen' });
  await assert.rejects(renderCheck({ urls: ['http://127.0.0.1:3000/'], projectRoot: '.', loopbackOnly: true, chromium: escaped }),
    error => error.code === 'WW_URL' && /example\.com/.test(error.message));
  assert.deepEqual(escaped.calls.screenshots, []);

  const chromium = fakeChromium();
  const result = await renderCheck({ urls: ['http://127.0.0.1:3000/'], projectRoot: '.', loopbackOnly: true, chromium });
  assert.equal(result.pages.length, VIEWS.length * THEMES.length);
  assert.equal(chromium.calls.routes.length, result.pages.length);
  const handler = chromium.calls.routes[0].handler;
  const aborted = [];
  const continued = [];
  const route = url => handler({ request: () => ({ url: () => url }), abort: () => aborted.push(url), continue: () => continued.push(url) });
  await route('https://example.com/x');
  await route('http://169.254.169.254/latest/meta-data');
  await route('http://127.0.0.1:3000/app.js');
  await route('data:text/plain,hi');
  assert.deepEqual(aborted, ['https://example.com/x', 'http://169.254.169.254/latest/meta-data']);
  assert.deepEqual(continued, ['http://127.0.0.1:3000/app.js', 'data:text/plain,hi']);
});

test('onPage sees each settled page and where its findings are; the result leaves the boxes out', async () => {
  const box = { x: 8, y: 1200, width: 120, height: 20 };
  const chromium = fakeChromium({ findings: [{ ...finding, box }], moving: [{ where: 'div', note: 'width still animates', box }] });
  const seen = [];
  const { pages } = await renderCheck({ urls: ['http://localhost:3000/'], projectRoot: '.', env: {}, chromium,
    onPage: async ({ page, url, view, theme, findings }) => { seen.push([url, view, theme, findings.map(f => f.box?.y)]); assert.equal(typeof page.screenshot, 'function'); } });
  assert.deepEqual(seen, [
    ['http://localhost:3000/', 'desktop', 'dark', [1200, 1200]], ['http://localhost:3000/', 'desktop', 'light', [1200]],
    ['http://localhost:3000/', 'phone', 'dark', [1200, 1200]], ['http://localhost:3000/', 'phone', 'light', [1200]],
  ]);
  assert.deepEqual(pages[0].findings, [finding, { name: 'reduced-motion', where: 'div', note: 'width still animates' }]);
});
