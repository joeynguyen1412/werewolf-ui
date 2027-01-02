import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { renderTokens } from '../src/write.mjs';
import { dtcgTokensToCss, resolveDtcgExport } from '../src/resolve.mjs';
import { tailwindCss } from '../src/tailwind.mjs';
import { COLOR_MODES, modeSelector } from '../src/color-mode.mjs';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tokens', file), 'utf8'));
const seed = Object.fromEntries(Object.entries(read('seed.json').seed).map(([field, token]) => [field, token.$value]));
const alias = read('alias.json');
const render = (colorMode) => renderTokens({ seed, alias, platforms: ['web'], colorMode });
const file = (artifacts, name) => artifacts.find((artifact) => artifact.path === name).content;
const jsonTokens = (artifacts, mode) => {
  const files = Object.fromEntries(artifacts.filter((a) => a.path.startsWith('json/')).map((a) => [a.path.slice(5), a.content]));
  return dtcgTokensToCss(resolveDtcgExport(files['werewolf.resolver.json'], files, { theme: mode }));
};
const blockAt = (css, selector) => {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start > -1, `missing block ${selector}`);
  return css.slice(start, css.indexOf('\n}', start));
};

test('every color mode keeps both token sets', async () => {
  for (const colorMode of COLOR_MODES) {
    const artifacts = await render(colorMode);
    const tailwind = file(artifacts, 'web/tailwind.css');
    const dark = jsonTokens(artifacts, 'dark');
    const light = jsonTokens(artifacts, 'light');
    assert.ok(tailwind.includes(`--color-background-page: ${dark['color-background-page']};`), colorMode);
    assert.ok(tailwind.includes(`--color-background-page: ${light['color-background-page']};`), colorMode);
    assert.doesNotMatch(tailwind, /Dark is the default/);
    assert.match(tailwind, new RegExp(`Color mode: ${colorMode}`));
  }
});

test('light puts light on :root and dark behind data-theme', async () => {
  const artifacts = await render('light');
  const tailwind = file(artifacts, 'web/tailwind.css');
  const light = jsonTokens(artifacts, 'light');
  const dark = jsonTokens(artifacts, 'dark');
  assert.match(blockAt(tailwind, ':root, [data-theme="light"]'), /color-scheme: light;/);
  assert.ok(blockAt(tailwind, ':root, [data-theme="light"]').includes(`--color-accent: ${light['color-accent']};`));
  assert.ok(blockAt(tailwind, '[data-theme="dark"]').includes(`--color-accent: ${dark['color-accent']};`));
  assert.ok(!tailwind.includes(':root, [data-theme="dark"]'));
  assert.ok(!tailwind.includes('prefers-color-scheme'));
  const werewolf = file(artifacts, 'web/werewolf.css');
  assert.ok(werewolf.indexOf(':root, [data-theme="light"] {') < werewolf.indexOf('[data-theme="dark"] {'));
  assert.ok(file(artifacts, 'web/light.css').includes(':root, [data-theme="light"] {'));
  assert.ok(file(artifacts, 'web/dark.css').includes('[data-theme="dark"] {'));
  assert.ok(!file(artifacts, 'web/dark.css').includes(':root, [data-theme="dark"]'));
});

test('system starts light and follows the OS to dark unless the root picks light', async () => {
  const artifacts = await render('system');
  const tailwind = file(artifacts, 'web/tailwind.css');
  const dark = jsonTokens(artifacts, 'dark');
  const media = tailwind.indexOf('@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {');
  assert.ok(media > -1);
  assert.ok(tailwind.indexOf(':root, [data-theme="light"] {') < media);
  assert.ok(media < tailwind.indexOf('\n[data-theme="dark"] {'));
  assert.ok(tailwind.slice(media, tailwind.indexOf('\n}', media + 1)).includes(`--color-accent: ${dark['color-accent']};`));
  for (const name of ['web/werewolf.css', 'web/dark.css']) {
    assert.ok(file(artifacts, name).includes('@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {'), name);
  }
});

test('dark keeps the original selectors', async () => {
  const tailwind = file(await render('dark'), 'web/tailwind.css');
  assert.match(blockAt(tailwind, ':root, [data-theme="dark"]'), /color-scheme: dark;/);
  assert.ok(tailwind.includes('\n[data-theme="light"] {'));
  assert.equal(modeSelector('dark', 'light'), '[data-theme="light"]');
});

test('an unknown color mode is refused', async () => {
  assert.throws(() => tailwindCss({ dark: {}, light: {}, colorMode: 'auto' }), /colorMode must be light, dark, system/);
  await assert.rejects(render('auto'), /colorMode must be light, dark, system/);
});
