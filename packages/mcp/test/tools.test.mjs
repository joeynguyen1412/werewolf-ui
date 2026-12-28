import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../core/src/index.mjs';
import { toolHandlers } from '../src/server.mjs';
import { fakeChromium } from '../../cli/test/helpers/fake-browser.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });

test('handlers expose the five core tools and the page check, and report missing components', async () => {
  const handlers = toolHandlers({ core, projectRoot: process.cwd() });
  assert.deepEqual(Object.keys(handlers).sort(), ['check_page', 'generate_theme', 'get_component', 'get_skill_file', 'lint', 'list_components', 'operate_page', 'search']);
  const found = await handlers.get_component({ name: 'button' });
  assert.equal(found.structuredContent.data.spec.name, 'button');
  const missing = await handlers.get_component({ name: 'not-a-component' });
  assert.equal(missing.isError, true);
  assert.equal(missing.structuredContent.diagnostics[0].code, 'WW_COMPONENT');
});

const handlers = toolHandlers({ core, projectRoot: '/display-only/root' });
const invalidCases = [
  ['list_components', { limit: 101 }, 'WW_ARGUMENT'],
  ['list_components', { limit: 0 }, 'WW_ARGUMENT'],
  ['list_components', { status: 'production' }, 'WW_ARGUMENT'],
  ['list_components', { cwd: '/outside' }, 'WW_ARGUMENT'],
  ['list_components', { cursor: 'stale' }, 'WW_CURSOR'],
  ['search', { query: '' }, 'WW_ARGUMENT'],
  ['search', { query: 'x'.repeat(501) }, 'WW_ARGUMENT'],
  ['search', { query: 'button', kind: 'file' }, 'WW_ARGUMENT'],
  ['get_component', { name: 'button', extra: true }, 'WW_ARGUMENT'],
  ['generate_theme', { seed: { accent: 'invalid' } }, 'WW_SEED'],
  ['generate_theme', { seed: { density: 'compact' } }, 'WW_SEED'],
  ['generate_theme', { seed: { 'gray-tint': 2 } }, 'WW_SEED'],
  ['generate_theme', { seed: {}, out: 'tokens' }, 'WW_ARGUMENT'],
  ['lint', {}, 'WW_ARGUMENT'],
  ['lint', { files: [], paths: [] }, 'WW_ARGUMENT'],
  ['lint', { files: [], fix: true }, 'WW_ARGUMENT'],
  ['lint', { paths: ['src/App.tsx'] }, 'WW_PATH'],
  ['lint', { files: Array.from({ length: 501 }, (_, i) => ({ path: `${i}.tsx`, content: '' })) }, 'WW_LIMIT'],
  ['lint', { files: [{ path: 'a.tsx', content: 'é'.repeat(524289) }] }, 'WW_LIMIT'],
  ['lint', { files: [{ path: 'a.tsx', content: '' }, { path: 'a.tsx', content: '' }] }, 'WW_ARGUMENT'],
  ['lint', { files: [], rules: ['WW_NOT_A_RULE'] }, 'WW_ARGUMENT'],
  ['check_page', {}, 'WW_ARGUMENT'],
  ['check_page', { url: 'http://localhost:3000/', width: 390 }, 'WW_ARGUMENT'],
  ['check_page', { url: 'localhost:3000' }, 'WW_URL'],
  ['check_page', { url: 'https://example.com/' }, 'WW_URL'],
  ['check_page', { url: 'http://169.254.169.254/latest/meta-data' }, 'WW_URL'],
  ['operate_page', {}, 'WW_ARGUMENT'],
  ['operate_page', { url: 'https://example.com/' }, 'WW_URL'],
  ['operate_page', { url: 'http://localhost:3000/', actions: [{ name: 'Email' }] }, 'WW_ARGUMENT'],
  ['operate_page', { url: 'http://localhost:3000/', actions: Array.from({ length: 21 }, () => ({ name: 'Email', action: 'clear' })) }, 'WW_ARGUMENT'],
];
for (const [index, [name, args, code]] of invalidCases.entries()) {
  test(`${name} invalid case ${index} returns ${code}`, async () => {
    const result = await handlers[name](args);
    assert.equal(result.isError, true);
    assert.equal(result.structuredContent.ok, false);
    assert.equal(result.structuredContent.data, null);
    assert.equal(result.structuredContent.diagnostics[0].code, code);
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  });
}

test('five tools return core data inside one versioned envelope', async () => {
  const files = [{ path: '/missing/display.tsx', content: 'export const App = () => <div className="p-4" />;' }];
  for (const [name, args, direct] of [
    ['list_components', {}, await core.listComponents({})],
    ['search', { query: 'button' }, await core.search({ query: 'button' })],
    ['get_component', { name: 'button' }, (() => {
      const { files: _files, ...rest } = core.getComponent({ name: 'button' });
      return { ...rest, installCommand: 'npx werewolf-ui add button',
        destinations: [
          { sourcePath: 'registry/werewolf/lib/utils.ts', target: 'lib/utils.ts' },
          { sourcePath: 'registry/werewolf/lib/field-surface.ts', target: 'lib/field-surface.ts' },
          { sourcePath: 'registry/werewolf/lib/agent-core.ts', target: 'lib/agent-core.ts' },
          { sourcePath: 'registry/werewolf/lib/agent-control.ts', target: 'lib/agent-control.ts' },
          { sourcePath: 'registry/werewolf/lib/indicator.ts', target: 'lib/indicator.ts' },
          { sourcePath: 'registry/werewolf/lib/presence.ts', target: 'lib/presence.ts' },
          { sourcePath: 'registry/werewolf/lib/mark-swap.ts', target: 'lib/mark-swap.ts' },
          { sourcePath: 'registry/werewolf/lib/reveal.ts', target: 'lib/reveal.ts' },
          { sourcePath: 'registry/werewolf/lib/direction.ts', target: 'lib/direction.ts' },
          { sourcePath: 'dist/tokens/web/tailwind.css', target: 'styles/werewolf.css' },
          { sourcePath: 'registry/werewolf/ui/button.tsx', target: 'components/ui/button.tsx' },
        ],
        native: { status: { ios: 'stable', android: 'stable' }, deferred: { variant: ['glossy', 'destructive-glossy'], props: ['asChild', 'type'] }, dataVersion: core.dataVersion } };
    })()],
    ['generate_theme', { seed: {} }, await core.generateTheme({ seed: {} })],
    ['lint', { files }, await core.lint({ files, options: {} })],
  ]) {
    const result = await handlers[name](args);
    assert.equal(result.isError, undefined);
    if (name === 'list_components' || name === 'search') {
      const { nextCursor, ...rest } = result.structuredContent.data;
      const { nextCursor: coreCursor, ...coreRest } = direct;
      assert.deepEqual(rest, coreRest);
      if (coreCursor === null) assert.equal(nextCursor, null);
      else assert.equal(JSON.parse(JSON.parse(Buffer.from(nextCursor, 'base64url').toString('utf8')).filters).platform, 'web');
      assert.deepEqual(result.structuredContent, { schemaVersion: 1, dataVersion: core.dataVersion, ok: true, data: { ...rest, nextCursor }, diagnostics: [] });
    } else {
      assert.deepEqual(result.structuredContent, { schemaVersion: 1, dataVersion: core.dataVersion, ok: true, data: direct, diagnostics: [] });
    }
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  }
});

test('missing component suggestions are bounded and useful', async () => {
  const result = await handlers.get_component({ name: 'buton' });
  const names = result.structuredContent.diagnostics[0].suggestions;
  assert.ok(names.includes('button'));
  assert.ok(names.length <= 3);
});

test('catalog paths preserve draft status, install command and opt-in source files', async () => {
  const compact = (await handlers.get_component({ name: 'button' })).structuredContent.data;
  assert.equal(compact.status, 'draft');
  assert.match(compact.installCommand, /^npx werewolf-ui /);
  assert.equal(compact.files, undefined);
  assert.ok(compact.destinations.some(file => file.sourcePath === 'registry/werewolf/ui/button.tsx' && file.target === 'components/ui/button.tsx'));
  const withSource = (await handlers.get_component({ name: 'button', includeSource: true })).structuredContent.data;
  assert.ok(withSource.files.every(file => !file.path.startsWith('/') && !file.path.includes('..')));
  assert.ok(withSource.files.some(file => file.target === 'styles/werewolf.css'));
});

test('every packaged component and search kind produces valid data', async () => {
  const catalog = await core.listComponents({ limit: 50 });
  for (const { name } of catalog.items) {
    const result = await handlers.get_component({ name });
    assert.equal(result.structuredContent.ok, true, name);
    assert.equal(result.structuredContent.data.spec.name, name);
  }
  for (const [kind, query] of [['component', 'button'], ['token', 'color'], ['rule', 'text']]) {
    const result = await handlers.search({ kind, query });
    assert.equal(result.structuredContent.ok, true);
    assert.ok(result.structuredContent.data.items.length > 0);
    assert.ok(result.structuredContent.data.items.every(item => item.kind === kind));
  }
});

test('lint accepts exact file-count and UTF-8 byte boundaries', async () => {
  const files = Array.from({ length: 500 }, (_, i) => ({ path: `${i}.tsx`, content: '' }));
  files[0].content = ' '.repeat(1048576);
  const result = await handlers.lint({ files });
  assert.equal(result.structuredContent.ok, true);
  assert.equal(result.structuredContent.data.checkedFiles.length, 500);
  assert.equal(result.structuredContent.data.coverage.limitFailures, 0);
});

test('lint preserves diagnostic truncation and explicit coverage failures', async () => {
  const content = `const App = () => <>${'<div className="dark:bg-accent" />'.repeat(1001)}</>;`;
  const result = await handlers.lint({ files: [{ path: 'App.tsx', content }] });
  assert.equal(result.structuredContent.ok, true);
  assert.equal(result.structuredContent.data.diagnostics.length, 1000);
  assert.ok(result.structuredContent.data.diagnostics.some(d => d.code === 'WW_TRUNCATED'));
  const broken = await handlers.lint({ files: [{ path: 'bad.tsx', content: 'const App = () => <div' }] });
  assert.equal(broken.structuredContent.data.coverage.parseFailures, 1);
  assert.ok(broken.structuredContent.data.diagnostics.some(d => d.code === 'WW_PARSE'));
});

test('paging cursors reject changed filters', async () => {
  const first = await handlers.list_components({ status: 'draft', limit: 1 });
  const cursor = first.structuredContent.data.nextCursor;
  const second = await handlers.list_components({ status: 'draft', cursor, limit: 1 });
  assert.notEqual(first.structuredContent.data.items[0].name, second.structuredContent.data.items[0].name);
  assert.equal((await handlers.list_components({ status: 'stable', cursor })).structuredContent.diagnostics[0].code, 'WW_CURSOR');
});

test('rule filtering preserves core data', async () => {
  const files = [{ path: 'App.tsx', content: 'export const App = () => <div className="p-4 dark:bg-red-500" />;' }];
  const result = await handlers.lint({ files, rules: ['WW_SPACING'] });
  assert.deepEqual(result.structuredContent.data, await core.lint({ files, options: { rules: ['WW_SPACING'] } }));
  assert.ok(result.structuredContent.data.diagnostics.every(d => d.code === 'WW_SPACING'));
});

test('check_page returns screenshot paths and findings for a page on this computer', async () => {
  const chromium = fakeChromium({ findings: [{ name: 'overflow', where: 'page', note: '420px wide in a 390px window' }] });
  const check = toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium, env: {} } }).check_page;
  const result = await check({ url: 'http://localhost:3000/settings' });
  assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
  const { screenshotsDir, pages } = result.structuredContent.data;
  assert.equal(pages.length, 4);
  assert.deepEqual(pages.map(p => [p.view, p.theme]), [['desktop', 'dark'], ['desktop', 'light'], ['phone', 'dark'], ['phone', 'light']]);
  for (const page of pages) {
    assert.ok(page.screenshot.startsWith(screenshotsDir));
    assert.deepEqual(page.findings, [{ name: 'overflow', where: 'page', note: '420px wide in a 390px window' }]);
  }
  // One load per view and theme, and one per view with reduced motion on.
  assert.deepEqual(chromium.calls.gotos, Array(6).fill('http://localhost:3000/settings'));

  const down = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: fakeChromium({ failGoto: true }), env: {} } })
    .check_page({ url: 'http://localhost:3999/' });
  assert.equal(down.structuredContent.diagnostics[0].code, 'WW_PAGE');
  const noBrowser = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: fakeChromium({ failLaunch: true }), env: {} } })
    .check_page({ url: 'http://localhost:3000/' });
  assert.equal(noBrowser.structuredContent.diagnostics[0].code, 'WW_BROWSER');
});

test('operate_page reads the bridge snapshot, runs actions in order and returns the snapshot after them', async () => {
  let checked = false;
  const entry = () => ({ name: 'Email alerts', kind: 'switch', state: { checked }, actions: ['toggle', 'setChecked'], disabled: false });
  const bridge = {
    snapshot: () => [entry()],
    invoke: async (name, action) => {
      if (name !== 'Email alerts') return { ok: false, reason: 'not-found', message: `No control named ${name}.` };
      if (action === 'toggle') checked = !checked;
      return { ok: true, entry: entry() };
    },
  };
  const chromium = fakeChromium({ bridge });
  const operate = toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium, env: {} } }).operate_page;
  const read = await operate({ url: 'http://localhost:3000/settings' });
  assert.equal(read.structuredContent.ok, true, JSON.stringify(read));
  assert.deepEqual(read.structuredContent.data, { url: 'http://localhost:3000/settings', bridge: true, controls: [entry()], results: [] });

  const acted = await operate({ url: 'http://localhost:3000/settings', actions: [{ name: 'Email alerts', action: 'toggle' }, { name: 'Missing', action: 'toggle' }] });
  const data = acted.structuredContent.data;
  assert.deepEqual(data.results, [
    { name: 'Email alerts', action: 'toggle', ok: true },
    { name: 'Missing', action: 'toggle', ok: false, reason: 'not-found', message: 'No control named Missing.' },
  ]);
  assert.deepEqual(data.controls[0].state, { checked: false });
  assert.deepEqual(data.after[0].state, { checked: true });
  assert.deepEqual(chromium.calls.invokes.map(([name, action, args]) => [name, action, args]), [['Email alerts', 'toggle', {}], ['Missing', 'toggle', {}]]);
  assert.ok(chromium.calls.routes.length > 0, 'requests are pinned to this computer');

  const none = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: fakeChromium(), env: {} } }).operate_page({ url: 'http://localhost:3000/' });
  assert.equal(none.structuredContent.data.bridge, false);
  assert.match(none.structuredContent.data.message, /AgentBridge/);
  const down = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: fakeChromium({ failGoto: true, bridge }), env: {} } })
    .operate_page({ url: 'http://localhost:3999/' });
  assert.equal(down.structuredContent.diagnostics[0].code, 'WW_PAGE');
});

test('operate_page waits for the page to stop loading, and marks what was still busy when the wait ran out', async () => {
  const bridge = { snapshot: () => [], invoke: async () => ({ ok: true, entry: null }) };
  const steady = fakeChromium({ bridge });
  const calm = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: steady, env: {} } })
    .operate_page({ url: 'http://localhost:3000/', actions: [{ name: 'Save', action: 'press' }] });
  assert.deepEqual(calm.structuredContent.data.results, [{ name: 'Save', action: 'press', ok: true }]);
  assert.equal(calm.structuredContent.data.busy, undefined);
  assert.equal(steady.calls.settles, 2, 'one wait before the first snapshot and one after the action');

  // The page loads in time, then the first action leaves it loading; the failed second action is not waited for.
  const slow = fakeChromium({ bridge: { ...bridge, invoke: async (name) => name === 'Save' ? { ok: true, entry: null } : { ok: false, reason: 'not-found', message: 'No control.' } }, busy: (count) => count === 2 });
  const busy = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: slow, env: {} } })
    .operate_page({ url: 'http://localhost:3000/', actions: [{ name: 'Save', action: 'press' }, { name: 'Missing', action: 'press' }] });
  assert.equal(busy.structuredContent.ok, true, JSON.stringify(busy));
  assert.deepEqual(busy.structuredContent.data.results, [
    { name: 'Save', action: 'press', ok: true, busy: true },
    { name: 'Missing', action: 'press', ok: false, reason: 'not-found', message: 'No control.' },
  ]);
  assert.equal(busy.structuredContent.data.busy, undefined);
  assert.equal(slow.calls.settles, 2);

  const loading = await toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium: fakeChromium({ bridge, busy: true }), env: {} } })
    .operate_page({ url: 'http://localhost:3000/' });
  assert.equal(loading.structuredContent.data.busy, true);
});

test('operate_page passes a list or a date range to the page, so range Sliders and DatePickers can be set', async () => {
  const bridge = {
    snapshot: () => [],
    invoke: async () => ({ ok: true, entry: null }),
  };
  const chromium = fakeChromium({ bridge });
  const operate = toolHandlers({ core, projectRoot: process.cwd(), browser: { chromium, env: {} } }).operate_page;
  const result = await operate({ url: 'http://localhost:3000/', actions: [
    { name: 'Price', action: 'setValue', value: [20, 80] },
    { name: 'Stay', action: 'setValue', value: { from: '2026-01-05', to: '2026-01-09' } },
    { name: 'Style', action: 'setValue', value: ['bold', 'italic'] },
    { name: 'Save', action: 'press' },
  ] });
  assert.equal(result.structuredContent.ok, true, JSON.stringify(result));
  assert.deepEqual(chromium.calls.invokes.map(([name, action, args]) => [name, action, args]), [
    ['Price', 'setValue', { value: [20, 80] }],
    ['Stay', 'setValue', { value: { from: '2026-01-05', to: '2026-01-09' } }],
    ['Style', 'setValue', { value: ['bold', 'italic'] }],
    ['Save', 'press', {}],
  ]);
  const nested = await operate({ url: 'http://localhost:3000/', actions: [{ name: 'Stay', action: 'setValue', value: { from: '2026-01-05', at: 'noon' } }] });
  assert.equal(nested.structuredContent.diagnostics[0].code, 'WW_ARGUMENT');
});
