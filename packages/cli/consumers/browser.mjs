import assert from 'node:assert/strict';
import path from 'node:path';
import net from 'node:net';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { readBuiltTokens } from '@werewolf-ui/tokens/build';
import { startProcess, stopProcess, waitForClose } from './process.mjs';
import { operatePage } from '../src/page-bridge.mjs';

async function freePort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(url, server) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (server.error) throw server.error;
    if (server.child.exitCode !== null || server.child.signalCode !== null) throw new Error('Consumer server exited before readiness.');
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch (error) {
      if (!['TypeError', 'TimeoutError'].includes(error.name)) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Consumer server readiness deadline exceeded.');
}

async function verifyTheme(page, theme, tokens) {
  await page.evaluate(theme => document.documentElement.setAttribute('data-theme', theme), theme);
  const styles = await page.getByRole('button', { name: 'Save project', exact: true }).evaluate((button, tokens) => {
    const values = getComputedStyle(button);
    const probe = document.createElement('span');
    button.append(probe);
    probe.style.color = tokens['color-accent'];
    const accent = getComputedStyle(probe).color;
    probe.style.color = tokens['color-text-on-accent'];
    const onAccent = getComputedStyle(probe).color;
    probe.style.color = tokens['color-background-page'];
    const expectedPage = getComputedStyle(probe).color;
    probe.style.color = tokens['color-text-primary'];
    const expectedText = getComputedStyle(probe).color;
    probe.remove();
    const main = getComputedStyle(document.querySelector('main'));
    return { fill: values.backgroundColor, text: values.color, accent, onAccent,
      page: main.backgroundColor, pageText: main.color, expectedPage, expectedText,
      height: values.height, radius: values.borderRadius, expectedRadius: tokens['radius-element'] };
  }, tokens);
  assert.equal(styles.fill, styles.accent, `${theme} generated accent fill`);
  assert.equal(styles.text, styles.onAccent, `${theme} generated on-accent text`);
  assert.equal(styles.radius, styles.expectedRadius, `${theme} generated radius`);
  assert.equal(styles.page, styles.expectedPage, `${theme} generated page background`);
  assert.equal(styles.pageText, styles.expectedText, `${theme} generated primary text`);
  assert.equal(styles.height, '32px');
  return styles;
}

async function verifyOutline(save) {
  const outline = await save.evaluate(button => {
    const styles = getComputedStyle(button);
    const probe = document.createElement('span');
    button.append(probe);
    probe.style.color = 'var(--color-focus-ring)';
    const expectedColor = getComputedStyle(probe).color;
    probe.remove();
    return { style: styles.outlineStyle, width: styles.outlineWidth, expected: styles.getPropertyValue('--outline-width-focus-ring').trim(),
      color: styles.outlineColor, expectedColor, offset: styles.outlineOffset, expectedOffset: styles.getPropertyValue('--outline-offset-focus-ring').trim() };
  });
  assert.equal(outline.color, outline.expectedColor, 'Visible focus color');
  assert.equal(outline.style, 'solid');
  assert.equal(outline.width, outline.expected);
  assert.equal(outline.offset, outline.expectedOffset);
}

async function verifyKeyboard(page) {
  await page.getByRole('textbox', { name: 'Project name', exact: true }).focus();
  await page.keyboard.press('Tab');
  const save = page.getByRole('button', { name: 'Save project', exact: true });
  assert.ok(await save.evaluate(button => button === document.activeElement));
  await verifyOutline(save);
  await page.keyboard.press('Tab');
  const trigger = page.getByRole('button', { name: 'Open settings', exact: true });
  assert.ok(await trigger.evaluate(button => button === document.activeElement));
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Project settings' });
  await dialog.waitFor({ state: 'visible' });
  assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)));
  for (let index = 0; index < 6; index++) {
    await page.keyboard.press('Tab');
    assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)), 'Dialog traps keyboard focus.');
  }
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await page.waitForFunction(button => button === document.activeElement, await trigger.elementHandle(), { timeout: 5000 });
  assert.ok(await trigger.evaluate(button => button === document.activeElement), 'Escape returns focus to the trigger.');
}

async function verifyTouch(browser, url, errors) {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    const input = page.getByRole('textbox', { name: 'Project name', exact: true });
    await input.waitFor({ state: 'visible' });
    const styles = await input.evaluate(input => ({ height: getComputedStyle(input).height, fontSize: getComputedStyle(input).fontSize }));
    assert.deepEqual(styles, { height: '36px', fontSize: '16px' });
    assert.equal(await page.getByRole('button', { name: 'Save project', exact: true }).evaluate(button =>
      getComputedStyle(button, '::before').minHeight), '44px');
    return styles;
  } finally { await context.close(); }
}

async function verifyNegativeChecks(page, dark, light) {
  const save = page.getByRole('button', { name: 'Save project', exact: true });
  await save.evaluate(button => { button.style.outlineColor = 'transparent'; });
  await assert.rejects(verifyKeyboard(page), /Visible focus color/);
  await save.evaluate(button => { button.style.outlineColor = ''; });
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
  const shadowedLight = await page.addStyleTag({ content: `[data-theme="light"] { --color-background-page: ${dark['color-background-page']}; }` });
  await assert.rejects(verifyTheme(page, 'light', light), /light generated page background/);
  await shadowedLight.evaluate(style => style.remove());
  await verifyTheme(page, 'light', light);
}

// The operate_page path in a real browser against the installed AgentBridge: what the page lists, then an action that
// opens the Dialog and one that types into it. The rest of the page is hidden behind the open Dialog.
async function verifyOperatePage(app, url) {
  const listed = result => result.map(entry => [entry.name, entry.kind]);
  const result = await operatePage({
    url,
    projectRoot: app.root,
    chromium,
    actions: [
      { name: 'Open settings', action: 'press' },
      { name: 'Workspace', action: 'setValue', value: 'Agent workspace' },
    ],
  });
  assert.equal(result.bridge, true, result.message);
  assert.deepEqual(listed(result.controls), [['Project name', 'input'], ['Save project', 'button'], ['Open settings', 'button']]);
  assert.deepEqual(result.results.map(step => step.ok), [true, true], JSON.stringify(result.results));
  assert.deepEqual(listed(result.after), [['Project settings', 'dialog'], ['Workspace', 'input'], ['Confirm settings', 'button']]);
  assert.equal(result.after[1].state.value, 'Agent workspace');
  return 'passed';
}

async function verifyRenderedPage({ app, browser, framework, report, url, evidence }) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.getByRole('textbox', { name: 'Project name', exact: true }).waitFor({ state: 'visible' });
  const jsonDir = path.join(app.root, 'exported-tokens/json');
  const dark = readBuiltTokens(jsonDir, { theme: 'dark' }).tokens;
  const light = readBuiltTokens(jsonDir, { theme: 'light' }).tokens;
  report.styles = { dark: await verifyTheme(page, 'dark', dark), light: await verifyTheme(page, 'light', light) };
  assert.notEqual(report.styles.dark.page, report.styles.light.page);
  await verifyKeyboard(page);
  await verifyNegativeChecks(page, dark, light);
  await page.screenshot({ path: path.join(evidence, `${framework}-${report.manager}.png`), fullPage: true });
  report.touch = await verifyTouch(browser, url, errors);
  assert.deepEqual(errors, [], 'Consumer renders without browser exceptions.');
  report.browser = 'passed';
}

export async function verifyBrowser(app, framework, report, evidence) {
  const port = await freePort();
  const url = `http://127.0.0.1:${port}`;
  const entry = framework === 'next' ? 'next/dist/bin/next' : 'vite/bin/vite.js';
  const args = framework === 'next' ? ['start', '--hostname', '127.0.0.1', '--port', String(port)] : ['preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'];
  const child = startProcess(process.execPath, [path.join(app.root, 'node_modules', entry), ...args], { cwd: app.root });
  const server = { child, error: null };
  child.on('error', error => { server.error = error; });
  let output = '';
  for (const stream of ['stdout', 'stderr']) child[stream].on('data', chunk => { output = (output + chunk).slice(-1048576); });
  let browser;
  try {
    await waitForServer(url, server);
    browser = await chromium.launch();
    await verifyRenderedPage({ app, browser, framework, report, url, evidence });
    report.operatePage = await verifyOperatePage(app, url);
  } finally {
    try { if (browser) await browser.close(); }
    finally {
      try { await stopProcess(child); }
      finally {
        await waitForClose(child);
        report.serverLog = output;
      }
    }
  }
}
