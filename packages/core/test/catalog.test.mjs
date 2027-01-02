import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createCore } from '../src/index.mjs';
import { createCatalog } from '../src/catalog.mjs';
import { packageName } from '../src/dependency-count.mjs';

const dataUrl = new URL('../data/manifest.json', import.meta.url);

test('catalog returns source, draft spec, usage and transitive dependencies together', async () => {
  const core = await createCore({ dataUrl });
  const button = core.getComponent({ name: 'button' });
  assert.equal(button.spec.name, 'button');
  assert.equal(button.status, button.spec.status);
  assert.equal(button.status, 'draft');
  assert.ok(button.files.some(file => file.content.includes('function Button')));
  assert.ok(button.files.some(file => file.target === 'styles/werewolf.css'));
  assert.ok(button.registryDependencies.includes('utils'));
  assert.ok(button.registryDependencies.includes('tokens'));
  assert.ok(button.usage.when.length > 0);
  assert.equal(Object.hasOwn(button, 'rules'), false);
  const surfaces = core.search({ query: 'concentric', kind: 'rule' }).items;
  assert.deepEqual(surfaces.map(item => item.name), ['references/surfaces.md']);
  assert.equal(button.dataVersion, '0.2.5');
  assert.throws(() => core.getComponent({ name: 'missing-component' }), { code: 'WW_COMPONENT' });
});

test('catalog supports deterministic pagination, filters and cursor validation', async () => {
  const core = await createCore({ dataUrl });
  const first = core.listComponents({ status: 'draft', limit: 2 });
  const second = core.listComponents({ status: 'draft', limit: 2, cursor: first.nextCursor });
  assert.equal(first.items.length, 2);
  assert.equal(second.items.length, 2);
  assert.ok(!second.items.some(item => first.items.some(previous => previous.name === item.name)));
  assert.ok(core.listComponents({ category: 'Actions' }).items.every(item => item.categories.includes('Actions')));
  assert.deepEqual(core.listComponents({ category: 'missing-category' }).items, []);
  assert.throws(() => core.listComponents({ status: 'stable', cursor: first.nextCursor }), { code: 'WW_CURSOR' });
  assert.throws(() => core.listComponents({ cursor: 'invalid' }), { code: 'WW_CURSOR' });
  const stale = Buffer.from(JSON.stringify({ dataVersion: 'old', filters: '{"operation":"list"}', offset: 2 })).toString('base64url');
  assert.throws(() => core.listComponents({ cursor: stale }), { code: 'WW_CURSOR' });
  for (const limit of [0, 101, 1.5, '10']) assert.throws(() => core.listComponents({ limit }), { code: 'WW_ARGUMENT' });
  assert.ok(core.listComponents({ limit: 100 }).items.every(item => !Object.hasOwn(item, 'spec') && !Object.hasOwn(item, 'files')));
  for (const category of ['', ' ', 1, null, {}]) {
    assert.throws(() => core.listComponents({ category }), { code: 'WW_ARGUMENT' });
  }
  for (const status of ['', 'unknown', 1, null, {}]) {
    assert.throws(() => core.listComponents({ status }), { code: 'WW_ARGUMENT' });
  }
});

test('component dependency closure is ordered, deduplicated and isolated from callers', async () => {
  const core = await createCore({ dataUrl });
  const sheet = core.getComponent({ name: 'sheet' });
  assert.ok(sheet.registryDependencies.includes('dialog'));
  assert.ok(sheet.registryDependencies.includes('button'));
  assert.ok(sheet.registryDependencies.indexOf('utils') < sheet.registryDependencies.indexOf('dialog'));
  assert.equal(new Set(sheet.files.map(file => file.path)).size, sheet.files.length);
  sheet.spec.title = 'Changed by caller';
  sheet.files[0].content = 'Changed by caller';
  const again = core.getComponent({ name: 'sheet' });
  assert.equal(again.title, 'Sheet');
  assert.notEqual(again.files[0].content, 'Changed by caller');
  assert.throws(() => core.getComponent({ name: 'utils' }), { code: 'WW_COMPONENT' });
});

test('search ranks exact names first and separates components, tokens and rules', async () => {
  const core = await createCore({ dataUrl });
  assert.equal(core.search({ query: 'button', kind: 'component' }).items[0].name, 'button');
  assert.ok(core.search({ query: 'color-text-primary', kind: 'token' }).items.some(item => item.name === 'color-text-primary'));
  assert.ok(core.search({ query: 'spacing', kind: 'rule' }).items.length > 0);
  const rules = core.search({ query: 'use', kind: 'rule', limit: 50 }).items;
  assert.ok(rules.length > 1, 'Each skill file must be its own search document.');
  assert.ok(rules.every(rule => rule.name === 'SKILL.md' || rule.name.startsWith('references/')));
  assert.ok(core.search({ query: 'nested radius', kind: 'rule' }).items.some(item => item.name === 'references/surfaces.md'));
  assert.deepEqual(core.search({ query: 'missing-result-xyz' }).items, []);
  for (const query of ['', ' ', 'x'.repeat(501), 123]) {
    assert.throws(() => core.search({ query }), { code: 'WW_ARGUMENT' });
  }
  assert.throws(() => core.search({ query: 'button', kind: 'invalid' }), { code: 'WW_ARGUMENT' });
  assert.deepEqual(core.search({ query: 'BUTTON' }), core.search({ query: 'button' }));
});

test('docs URLs use the packaged site origin and only known component pages', async () => {
  const core = await createCore({ dataUrl });
  const { siteUrl } = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  assert.equal(core.docsUrl({}), `${siteUrl}/docs/installation`);
  assert.equal(core.docsUrl({ name: 'date-picker' }), `${siteUrl}/components/date-picker`);
  for (const name of ['utils', 'tokens', 'missing-component', 'Button', '../docs', '']) {
    assert.throws(() => core.docsUrl({ name }), { code: 'WW_COMPONENT', exitCode: 2 });
  }
});

test('search matches any query word, ranks by matched words and puts components before rules on a tie', async () => {
  const core = await createCore({ dataUrl });
  const names = query => core.search({ query, limit: 50 }).items.map(item => item.name);
  assert.equal(names('delete confirm')[0], 'alert-dialog', 'no single item needs every word');
  assert.equal(names('the data table of invoices')[0], 'table', 'stop words are ignored and a word may start a longer one');
  assert.ok(names('skeletons').includes('skeleton'), 'a plural also finds its singular');
  const ranked = core.search({ query: 'command palette', limit: 50 }).items;
  assert.ok(ranked.findIndex(item => item.kind === 'rule') > ranked.findIndex(item => item.kind === 'component'));
  assert.doesNotThrow(() => core.search({ query: 'of the' }), 'a query of only stop words still runs on those words');
});

test('list, search and get report the same dependency counts as the install closure', async () => {
  const core = await createCore({ dataUrl });
  const listed = [];
  let cursor;
  do {
    const page = core.listComponents({ limit: 50, cursor });
    listed.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  assert.ok(listed.length > 0);
  for (const item of listed) {
    const full = core.getComponent({ name: item.name });
    assert.deepEqual(full.dependencyCount, item.dependencyCount, item.name);
    assert.equal(item.dependencyCount.registry.total, full.registryDependencies.length, item.name);
    assert.equal(item.dependencyCount.npm.total, new Set(full.dependencies.map(packageName)).size, item.name);
    assert.equal(item.dependencyCount.npm.direct, item.dependencies.length, item.name);
    assert.equal(item.dependencyCount.registry.direct, item.registryDependencies.length, item.name);
  }
  const found = core.search({ query: 'button', kind: 'component' }).items.find(record => record.name === 'button');
  assert.deepEqual(found.dependencyCount, listed.find(item => item.name === 'button').dependencyCount);
  assert.ok(core.search({ query: 'radius', kind: 'token' }).items.every(record => !('dependencyCount' in record)));
});

test('remote index entries follow the bundled components in list and search, and leave results unchanged when absent', async () => {
  const { normalizeIndex } = await import('../src/registry-index.mjs');
  const { remoteIndex, source } = await import('./fixtures/remote-index.mjs');
  const core = await createCore({ dataUrl });
  const remote = normalizeIndex(remoteIndex(), { namespace: '@acme', ...source }).entries;
  const total = core.listComponents({ limit: 50 });
  assert.deepEqual(core.listComponents({ limit: 50, remote: [] }), total);
  assert.deepEqual(core.search({ query: 'button', remote: [] }), core.search({ query: 'button' }));

  // Page through everything: bundled components first, then the remote records.
  const all = [];
  let cursor;
  do {
    const page = core.listComponents({ limit: 50, remote, ...(cursor && { cursor }) });
    all.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  const records = all.filter(item => item.namespace === '@acme');
  assert.deepEqual(records.map(item => item.name), ['@acme/team-members', '@acme/glow', '@acme/count-up']);
  assert.deepEqual(Object.keys(records[0]).sort(), ['access', 'item', 'kind', 'name', 'namespace', 'source', 'summary', 'title', 'useWhen']);
  assert.equal(all.indexOf(records[0]), all.length - 3);

  assert.deepEqual(core.listComponents({ category: 'effect', remote }).items.map(item => item.name), ['@acme/glow']);
  assert.deepEqual(core.listComponents({ status: 'draft', limit: 50, remote }).items.filter(item => item.namespace), []);

  const byIntent = core.search({ query: 'invite people', remote });
  assert.equal(byIntent.items[0].name, '@acme/team-members', 'the entry matching every word comes first');
  assert.deepEqual(byIntent.items[0], { kind: 'screen', name: '@acme/team-members', namespace: '@acme', title: 'Team members',
    description: remote[0].summary, item: 'settings', access: 'key', source: remote[0].source, score: 1 });
  assert.equal(core.search({ query: 'glow', remote }).items.find(item => item.name === '@acme/glow').score, 3);
  assert.deepEqual(core.search({ query: 'soft pool', kind: 'effect', remote }).items.map(item => item.name), ['@acme/glow']);
  assert.deepEqual(core.search({ query: 'dashboard', kind: 'motion', remote }).items.map(item => item.name), ['@acme/count-up']);
  assert.ok(core.search({ query: 'invite people', kind: 'component', remote }).items.every(item => item.kind === 'component' && !item.namespace));
  assert.throws(() => core.search({ query: 'x', kind: 'page' }), { code: 'WW_ARGUMENT' });

  // A cursor goes stale when the remote set changes between pages.
  const first = core.search({ query: 'a', limit: 1, remote });
  assert.throws(() => core.search({ query: 'a', limit: 1, remote: remote.slice(1), cursor: first.nextCursor }), { code: 'WW_CURSOR' });
});

test('catalog token search resolves $root tokens as group names and rejects legacy DEFAULT', async () => {
  const core = await createCore({ dataUrl });
  for (const name of ['color-border', 'color-accent']) {
    const items = core.search({ query: name, kind: 'token', limit: 20 }).items;
    assert.ok(items.some(item => item.name === name), `expected ${name} in token search`);
    assert.ok(!items.some(item => item.name === `${name}-$root`), `must not expose ${name}-$root`);
  }
  const manifest = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  manifest.tokens.alias.color.border = { DEFAULT: { $type: 'color', $value: '{_derived.neutral.border}' } };
  assert.throws(() => createCatalog(manifest), /\$root/);
});
