import test from 'node:test';
import assert from 'node:assert/strict';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { detectColorMode } from '../src/color-mode.mjs';
import { createCore } from '../../core/src/index.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const cli = (app, args) => runCli([...args, '--yes', '--json'], { cwd: app.root, core, isTTY: false, env: {} });
const init = (app, args = []) => cli(app, ['init', ...args]);
const rootBlock = css => css.slice(css.indexOf(':root, [data-theme='), css.indexOf('{', css.indexOf(':root, [data-theme=')));

test('a new app with no theme of its own starts light, with both modes installed', async t => {
  const app = await consumer(t);
  const { exitCode, result } = await init(app);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.deepEqual(result.data.colorMode, { value: 'light', source: 'default', evidence: [] });
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'light');
  const css = await app.read('styles/werewolf.css');
  assert.equal(rootBlock(css), ':root, [data-theme="light"] ');
  assert.match(css, /\n\[data-theme="dark"\] \{\n  color-scheme: dark;/);
  assert.ok(result.data.hints.some(hint => /^Color mode light: the default/.test(hint)));
});

test('an existing dark app stays dark, and the result says which line decided it', async t => {
  const app = await consumer(t, { framework: 'next' });
  await app.write('app/layout.tsx', 'export default function RootLayout({ children }) {\n  return (\n    <html lang="en" className="dark antialiased">\n      <body>{children}</body>\n    </html>\n  )\n}\n');
  const { exitCode, result } = await init(app);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.equal(result.data.colorMode.value, 'dark');
  assert.equal(result.data.colorMode.source, 'detected');
  assert.deepEqual(result.data.colorMode.decidedBy, { path: 'app/layout.tsx', line: 3, signal: '<html> class "dark"' });
  assert.equal(rootBlock(await app.read('styles/werewolf.css')), ':root, [data-theme="dark"] ');
});

test('an app that follows the OS gets system', async t => {
  const app = await consumer(t);
  await app.write('src/index.css', '@import "tailwindcss";\n\n:root { --background: white; }\n@media (prefers-color-scheme: dark) {\n  :root { --background: black; }\n}\n');
  const { result } = await init(app);
  assert.equal(result.data.colorMode.value, 'system');
  assert.deepEqual(result.data.colorMode.decidedBy, { path: 'src/index.css', line: 4, signal: '@media (prefers-color-scheme: dark)' });
  assert.match(await app.read('styles/werewolf.css'), /@media \(prefers-color-scheme: dark\) \{\n  :root:not\(\[data-theme="light"\]\) \{/);
});

test('a fixed theme beats a default, and a default beats following the OS', async t => {
  const app = await consumer(t, { framework: 'next' });
  await app.write('app/globals.css', '@import "tailwindcss";\n@media (prefers-color-scheme: dark) { :root { color: white; } }\n');
  await app.write('app/providers.tsx', '<ThemeProvider attribute="class" defaultTheme="light" enableSystem>{children}</ThemeProvider>\n');
  assert.equal((await detectColorMode({ root: app.root, css: 'app/globals.css' })).value, 'light');
  await app.write('app/layout.tsx', '<html data-theme="dark">');
  const found = await detectColorMode({ root: app.root, css: 'app/globals.css' });
  assert.equal(found.value, 'dark');
  assert.equal(found.evidence.length, 4);
});

test('color-scheme on :root counts, but a class or media rule does not set the default', async t => {
  const app = await consumer(t);
  await app.write('src/index.css', '@import "tailwindcss";\n.dark { color-scheme: dark; }\nhtml.dark { color-scheme: dark; }\n');
  assert.equal(await detectColorMode({ root: app.root, css: 'src/index.css' }), null);
  await app.write('src/index.css', '@import "tailwindcss";\n/* :root { color-scheme: dark; } */\n:root {\n  color-scheme: dark;\n}\n');
  const found = await detectColorMode({ root: app.root, css: 'src/index.css' });
  assert.deepEqual([found.value, found.decidedBy.line], ['dark', 4]);
});

test('--color-mode wins over detection, and an invalid value is an argument error', async t => {
  const app = await consumer(t);
  await app.write('src/index.css', '@import "tailwindcss";\n:root { color-scheme: dark; }\n');
  const chosen = await init(app, ['--color-mode', 'light']);
  assert.equal(chosen.result.data.colorMode.source, 'flag');
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'light');
  const invalid = await init(app, ['--color-mode', 'auto']);
  assert.equal(invalid.exitCode, 2);
  assert.equal(invalid.result.diagnostics[0].code, 'WW_ARGUMENT');
});

test('a project set up before color modes keeps dark until the user picks one', async t => {
  const app = await consumer(t);
  assert.equal((await init(app, ['--color-mode', 'dark'])).exitCode, 0);
  const config = JSON.parse(await app.read('werewolf.json'));
  delete config.colorMode;
  await app.write('werewolf.json', config);
  const rerun = await init(app);
  assert.equal(rerun.exitCode, 0, JSON.stringify(rerun.result));
  assert.equal(rerun.result.data.colorMode.source, 'legacy');
  assert.deepEqual(rerun.result.data.changedFiles, []);
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, undefined);
  const picked = await init(app, ['--color-mode', 'system']);
  assert.equal(picked.exitCode, 0, JSON.stringify(picked.result));
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'system');
  assert.match(await app.read('styles/werewolf.css'), /prefers-color-scheme: dark/);
});

test('theme --color-mode switches the mode and keeps the seed', async t => {
  const app = await consumer(t);
  assert.equal((await init(app)).exitCode, 0);
  const seed = await app.read('tokens/seed.json');
  const switched = await cli(app, ['theme', '--color-mode', 'dark']);
  assert.equal(switched.exitCode, 0, JSON.stringify(switched.result));
  assert.deepEqual(switched.result.data.changedFiles.sort(), ['.werewolf/managed.json', 'styles/werewolf.css', 'werewolf.json']);
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'dark');
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(rootBlock(await app.read('styles/werewolf.css')), ':root, [data-theme="dark"] ');
  assert.deepEqual((await cli(app, ['theme', '--color-mode', 'dark'])).result.data.changedFiles, []);
  const added = await cli(app, ['theme', '--accent', '#7c5cff']);
  assert.equal(added.exitCode, 0);
  assert.equal(rootBlock(await app.read('styles/werewolf.css')), ':root, [data-theme="dark"] ');
  const conflict = await init(app, ['--color-mode', 'light']);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
});
