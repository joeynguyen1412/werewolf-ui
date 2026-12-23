import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { normalizeIndex } from '../../core/src/registry-index.mjs';
import { remoteIndex, source } from '../../core/test/fixtures/remote-index.mjs';
import { runCli } from '../../cli/src/run.mjs';
import { nativeNames } from '../../../scripts/native-components.mjs';
import { inputSchemas, outputSchemas } from '../src/schemas.mjs';
import { toolHandlers } from '../src/server.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const handlers = toolHandlers({ core, projectRoot: '/never-read' });

function ok(result, tool) {
  assert.equal(result.isError, undefined, JSON.stringify(result.structuredContent));
  assert.equal(result.structuredContent.ok, true, JSON.stringify(result.structuredContent.diagnostics));
  assert.equal(outputSchemas[tool].safeParse(result.structuredContent).success, true,
    JSON.stringify(outputSchemas[tool].safeParse(result.structuredContent).error?.issues));
  assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
  return result.structuredContent.data;
}

async function everyComponent(args) {
  const names = [];
  let cursor;
  do {
    const page = ok(await handlers.list_components({ ...args, limit: 50, cursor }), 'list_components');
    names.push(...page.items.filter(item => item.type === 'registry:ui').map(item => item.name));
    cursor = page.nextCursor;
  } while (cursor);
  return names;
}

test('catalog tool schemas accept platform web, ios and android', () => {
  for (const platform of ['web', 'ios', 'android']) {
    assert.equal(inputSchemas.list_components.safeParse({ platform }).success, true, platform);
    assert.equal(inputSchemas.search.safeParse({ query: 'button', platform }).success, true, platform);
    assert.equal(inputSchemas.get_component.safeParse({ name: 'button', platform }).success, true, platform);
  }
  for (const [schema, value] of [
    [inputSchemas.list_components, { platform: 'desktop' }],
    [inputSchemas.search, { query: 'button', platform: 'native' }],
    [inputSchemas.get_component, { name: 'button', platform: 'web', extra: true }],
  ]) {
    assert.equal(schema.safeParse(value).success, false);
  }
});

test('list_components and search treat platform web as the React registry', async () => {
  assert.deepEqual(ok(await handlers.list_components({ platform: 'web', limit: 3 }), 'list_components'),
    ok(await handlers.list_components({ limit: 3 }), 'list_components'));
  assert.deepEqual(ok(await handlers.search({ query: 'button', platform: 'web' }), 'search'),
    ok(await handlers.search({ query: 'button' }), 'search'));
});

test('list_components platform ios and android returns only generated components, in catalog order', async () => {
  const catalog = await everyComponent({});
  for (const platform of ['ios', 'android']) {
    const ready = core.native.list({ platform }).map(item => item.name);
    const items = [];
    let cursor;
    do {
      const page = ok(await handlers.list_components({ platform, limit: 50, ...(cursor ? { cursor } : {}) }), 'list_components');
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    assert.deepEqual(items.map(item => item.name), catalog.filter(name => ready.includes(name)), platform);
    assert.deepEqual(items.map(item => item.type), Array(ready.length).fill('registry:ui'), platform);
    assert.equal(items.some(item => item.namespace), false, platform);
  }
});

test('list_components platform keeps the status filter and rejects a cursor from another platform', async () => {
  const stable = ok(await handlers.list_components({ platform: 'ios', status: 'stable', limit: 50 }), 'list_components');
  assert.deepEqual(stable.items, []);
  const first = ok(await handlers.list_components({ platform: 'ios', limit: 1 }), 'list_components');
  const second = ok(await handlers.list_components({ platform: 'ios', cursor: first.nextCursor, limit: 1 }), 'list_components');
  assert.notEqual(first.items[0].name, second.items[0].name);
  const changed = await handlers.list_components({ platform: 'android', cursor: first.nextCursor, limit: 1 });
  assert.equal(changed.structuredContent.diagnostics[0].code, 'WW_CURSOR');
  const bad = await handlers.list_components({ platform: 'watch' });
  assert.equal(bad.structuredContent.diagnostics[0].code, 'WW_ARGUMENT');
});

test('search platform keeps generated components and still returns tokens and rules', async () => {
  const ready = new Set(core.native.list({ platform: 'ios' }).map(item => item.name));
  const components = ok(await handlers.search({ query: 'button', kind: 'component', platform: 'ios', limit: 50 }), 'search');
  assert.ok(components.items.some(item => item.name === 'button'));
  assert.ok(components.items.every(item => item.kind === 'component' && ready.has(item.name)));
  const hoverCard = ok(await handlers.search({ query: 'hover-card', kind: 'component', platform: 'android', limit: 50 }), 'search');
  assert.equal(hoverCard.items.some(item => item.name === 'hover-card'), false);
  const webHoverCard = ok(await handlers.search({ query: 'hover-card', kind: 'component', limit: 50 }), 'search');
  assert.equal(webHoverCard.items.some(item => item.name === 'hover-card'), true);
  const tokens = ok(await handlers.search({ query: 'color-text-primary', kind: 'token', platform: 'ios' }), 'search');
  assert.ok(tokens.items.some(item => item.kind === 'token' && item.name === 'color-text-primary'));
  const rules = ok(await handlers.search({ query: 'text', kind: 'rule', platform: 'android' }), 'search');
  assert.ok(rules.items.length > 0);
  assert.ok(rules.items.every(item => item.kind === 'rule'));
});

test('get_component returns native status and deferred, and generated source when platform is set', async () => {
  const button = ok(await handlers.get_component({ name: 'button' }), 'get_component');
  assert.deepEqual(button.native, {
    status: { ios: 'stable', android: 'stable' },
    deferred: { variant: ['glossy', 'destructive-glossy'], props: ['asChild', 'type'] },
    dataVersion: core.dataVersion,
  });
  assert.equal(button.installCommand, 'npx werewolf-ui add button');
  assert.ok(button.destinations.some(file => file.sourcePath === 'registry/werewolf/ui/button.tsx'));

  const web = ok(await handlers.get_component({ name: 'button', platform: 'web' }), 'get_component');
  assert.deepEqual(web.native, button.native);
  assert.equal(web.installCommand, button.installCommand);

  for (const [platform, path] of [['ios', 'ios/WerewolfButton.swift'], ['android', 'android/WerewolfButton.kt']]) {
    const view = ok(await handlers.get_component({ name: 'button', platform }), 'get_component');
    assert.deepEqual(view.native.status, button.native.status);
    assert.deepEqual(view.native.deferred, button.native.deferred);
    assert.deepEqual(view.native.source, core.native.source({ name: 'button', platform }));
    assert.equal(view.native.source.path, path);
    assert.equal(view.installCommand, `npx werewolf-ui add button --platform ${platform}`);
    assert.ok(view.destinations.some(file => file.sourcePath === 'registry/werewolf/ui/button.tsx'));
  }

  const badge = ok(await handlers.get_component({ name: 'badge', platform: 'android' }), 'get_component');
  assert.deepEqual(badge.native.deferred, {});
  assert.deepEqual(badge.native.source, core.native.source({ name: 'badge', platform: 'android' }));

  const input = ok(await handlers.get_component({ name: 'input' }), 'get_component');
  assert.deepEqual(input.native.deferred.components, ['InputGroup', 'InputGroupButton', 'InputGroupAddon']);

  const webOnly = ok(await handlers.get_component({ name: 'command' }), 'get_component');
  assert.deepEqual(webOnly.native, { status: {}, deferred: {}, dataVersion: core.dataVersion });
  const unsupported = await handlers.get_component({ name: 'command', platform: 'ios' });
  assert.equal(unsupported.structuredContent.ok, false);
  assert.equal(unsupported.structuredContent.diagnostics[0].code, 'WW_NATIVE_UNSUPPORTED');
  assert.match(unsupported.structuredContent.diagnostics[0].message, /command is not generated for ios\. Status: none\. Deferred: none\./);
});

test('ios and android pages leave out remote registry entries', async () => {
  const entries = normalizeIndex(remoteIndex(), { namespace: '@acme', ...source }).entries;
  const remote = {
    async load() { return { entries, warnings: [] }; },
    async keyStatus() { return { keyAvailable: false, signIn: null }; },
  };
  const remoteHandlers = toolHandlers({ core, projectRoot: '/never-read', remote });
  const listed = ok(await remoteHandlers.list_components({ platform: 'ios', limit: 50 }), 'list_components');
  assert.equal(listed.items.some(item => item.namespace), false);
  assert.deepEqual(listed.items.map(item => item.name), ok(await handlers.list_components({ platform: 'ios', limit: 50 }), 'list_components').items.map(item => item.name));
  const found = ok(await remoteHandlers.search({ query: 'glow', platform: 'android', limit: 50 }), 'search');
  assert.equal(found.items.some(item => item.namespace), false);
  const web = ok(await remoteHandlers.list_components({ category: 'effect' }), 'list_components');
  assert.deepEqual(web.items.map(item => item.name), ['@acme/glow']);
});

test('platform ios and android keep the remote entries whose platforms include them', async () => {
  const native = {
    name: 'native-home', kind: 'screen', title: 'Native home', summary: 'A home screen for a phone app.', useWhen: ['build a home screen for a phone app'],
    item: 'native-home', usage: { api: 'HomeScreen()', example: 'HomeScreen()' }, needs: { client: false, npm: [] }, access: 'key',
    recipe: { shell: 'focus', regions: [{ region: 'main', components: ['button'] }] }, platforms: ['ios', 'android'],
  };
  const both = { ...native, name: 'both-home', title: 'Both home', item: 'both-home', platforms: ['web', 'ios'] };
  const web = { ...native, name: 'web-home', title: 'Web home', item: 'web-home', platforms: undefined };
  const entries = normalizeIndex(remoteIndex([native, both, web]), { namespace: '@acme', ...source }).entries;
  const remote = {
    async load() { return { entries, warnings: [] }; },
    async keyStatus() { return { keyAvailable: false, signIn: null }; },
  };
  const remoteHandlers = toolHandlers({ core, projectRoot: '/never-read', remote });
  const names = async (tool, args) => ok(await remoteHandlers[tool]({ limit: 50, ...args }), tool).items.filter(item => item.namespace).map(item => item.name).sort();
  assert.deepEqual(await names('list_components', { platform: 'ios', category: 'screen' }), ['@acme/both-home', '@acme/native-home']);
  assert.deepEqual(await names('list_components', { platform: 'android', category: 'screen' }), ['@acme/native-home']);
  assert.deepEqual(await names('list_components', { category: 'screen' }), ['@acme/both-home', '@acme/web-home']);
  assert.deepEqual(await names('search', { query: 'home', platform: 'ios' }), ['@acme/both-home', '@acme/native-home']);
  assert.deepEqual(await names('search', { query: 'home', platform: 'android' }), ['@acme/native-home']);
  assert.deepEqual(await names('search', { query: 'home' }), ['@acme/both-home', '@acme/web-home']);
  const listed = ok(await remoteHandlers.list_components({ platform: 'ios', category: 'screen' }), 'list_components');
  assert.deepEqual(listed.items.find(item => item.name === '@acme/native-home').platforms, ['ios', 'android']);
});

test('remote details select one platform without mutating cached recipes or exposing source', async () => {
  const entry = {
    ...remoteIndex().entries[0], platforms: ['web', 'ios', 'android'], platformItems: { ios: 'phone', android: 'tablet' },
    recipe: { shell: 'focus', regions: [{ region: 'main', components: ['button'], platformComponents: { ios: ['button', 'list'], android: ['badge'] } }] },
  };
  const entries = normalizeIndex(remoteIndex([entry]), { namespace: '@acme', ...source }).entries;
  const remote = {
    async load() { return { entries, warnings: [] }; },
    async keyStatus() { return { keyAvailable: true, signIn: null }; },
  };
  const tools = toolHandlers({ core, projectRoot: '/never-read', remote });
  for (const [platform, item, components] of [['ios', 'phone', ['button', 'list']], ['android', 'tablet', ['button', 'badge']], [undefined, entry.item, ['button']]]) {
    const detail = ok(await tools.get_component({ name: entries[0].name, platform, includeSource: true }), 'get_component');
    assert.deepEqual(detail.recipe.regions, [{ region: 'main', components }]);
    assert.equal(detail.item, item);
    assert.equal(detail.installCommand, 'npx werewolf-ui add @acme/' + item + (platform ? ' --platform ' + platform : ''));
    assert.equal(detail.files, undefined);
    assert.equal(ok(await tools.list_components({ category: 'screen', platform }), 'list_components').items[0].item, item);
    assert.equal(ok(await tools.search({ query: entry.title, kind: 'screen', platform }), 'search').items[0].item, item);
  }
});

test('a native request for a web-only remote entry stops before key lookup', async () => {
  const entries = normalizeIndex(remoteIndex(), { namespace: '@acme', ...source }).entries;
  const remote = {
    async load() { return { entries, warnings: [] }; },
    async keyStatus() { assert.fail('unsupported platform'); },
  };
  const result = await toolHandlers({ core, projectRoot: '/never-read', remote }).get_component({ name: '@acme/glow', platform: 'ios' });
  assert.equal(result.structuredContent.diagnostics[0].code, 'WW_ARGUMENT');
  assert.match(result.structuredContent.diagnostics[0].message, /unavailable on ios/);
});

function cursorPlatform(cursor) {
  return JSON.parse(JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')).filters).platform;
}

test('omitted platform and platform web share a cursor that records web, and that cursor fails on another platform', async () => {
  const omitted = ok(await handlers.list_components({ limit: 1 }), 'list_components');
  const web = ok(await handlers.list_components({ platform: 'web', limit: 1 }), 'list_components');
  assert.equal(web.nextCursor, omitted.nextCursor);
  assert.equal(cursorPlatform(omitted.nextCursor), 'web');
  assert.deepEqual(omitted.items, (await core.listComponents({ limit: 1 })).items);
  const continued = ok(await handlers.list_components({ cursor: omitted.nextCursor, limit: 1 }), 'list_components');
  assert.notEqual(continued.items[0].name, omitted.items[0].name);
  const crossed = await handlers.list_components({ platform: 'ios', cursor: omitted.nextCursor, limit: 1 });
  assert.equal(crossed.structuredContent.diagnostics[0].code, 'WW_CURSOR');

  const searchOmitted = ok(await handlers.search({ query: 'button', limit: 1 }), 'search');
  const searchWeb = ok(await handlers.search({ query: 'button', platform: 'web', limit: 1 }), 'search');
  assert.equal(searchWeb.nextCursor, searchOmitted.nextCursor);
  assert.equal(cursorPlatform(searchOmitted.nextCursor), 'web');
  const searchCross = await handlers.search({ query: 'button', platform: 'android', cursor: searchOmitted.nextCursor, limit: 1 });
  assert.equal(searchCross.structuredContent.diagnostics[0].code, 'WW_CURSOR');
});

test('get_component native source is the file add --platform writes and carries the catalog dataVersion', async (t) => {
  const calls = [];
  const tracked = {
    ...core,
    native: {
      ...core.native,
      source(args) {
        calls.push(args);
        return core.native.source(args);
      },
      generate() {
        throw new Error('generate is not the MCP source');
      },
    },
  };
  const trackedHandlers = toolHandlers({ core: tracked, projectRoot: '/never-read' });
  const pilots = nativeNames();
  const projects = {
    ios: { marker: ['Package.swift', 'let package = Package(name: "App")\n'], file: name => `Sources/Generated/Werewolf${name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')}.swift` },
    android: { marker: ['build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "dev.werewolfui"\n}\n'], file: name => `src/main/kotlin/dev/werewolfui/Werewolf${name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')}.kt` },
  };
  for (const [platform, project] of Object.entries(projects)) {
    const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf-mcp-native-')));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    await fs.writeFile(path.join(root, project.marker[0]), project.marker[1]);
    const initialized = await runCli(['init', '--yes', '--json', '--platform', platform], { cwd: root, core, isTTY: false, env: {} });
    assert.equal(initialized.exitCode, 0, JSON.stringify(initialized.result));
    const added = await runCli(['add', ...pilots, '--platform', platform, '--yes', '--json'], { cwd: root, core, isTTY: false, env: {} });
    assert.equal(added.exitCode, 0, JSON.stringify(added.result));
    for (const name of pilots) {
      const view = ok(await trackedHandlers.get_component({ name, platform }), 'get_component');
      const catalog = core.native.source({ name, platform });
      assert.equal(view.native.dataVersion, core.dataVersion);
      assert.deepEqual(view.native.source, catalog);
      assert.equal(await fs.readFile(path.join(root, project.file(name)), 'utf8'), view.native.source.content);
    }
  }
  assert.deepEqual(calls, ['ios', 'android'].flatMap(platform => pilots.map(name => ({ name, platform }))));
});
