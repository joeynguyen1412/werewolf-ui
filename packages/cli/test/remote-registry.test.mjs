import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { consumer } from './helpers/consumer.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';
import { parseItemName, registryHeaders, remoteDestination, requestJson, validateRegistries } from '../src/registries.mjs';
import { writeCredentials } from '../src/credentials.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const TEMPLATE = 'https://registry.example/r/{name}.json';

const ITEMS = {
  shell: {
    name: 'shell', type: 'registry:block', dependencies: ['@tabler/icons-react'], registryDependencies: ['@werewolf/button'],
    files: [{ path: 'registry/blocks/shell/shell.tsx', type: 'registry:block', target: 'components/blocks/shell/shell.tsx',
      content: 'import { Button } from "@/components/ui/button"\nimport { cn } from "@/lib/utils"\nexport const Shell = () => <Button className={cn("x")} />\n' }],
  },
  page: {
    name: 'page', type: 'registry:block', registryDependencies: ['@acme/shell', 'input'],
    files: [
      { path: 'registry/blocks/page/page.tsx', type: 'registry:block', target: 'components/blocks/page/page.tsx',
        content: 'import { Shell } from "../shell/shell"\nimport { Input } from "@/components/ui/input"\nexport const Page = () => <Shell />\n' },
      { path: 'registry/styles/page.css', type: 'registry:file', target: 'styles/page.css', content: '.page { display: grid; }\n' },
    ],
  },
};

function fakeRegistry({ items = ITEMS, key = 'secret' } = {}) {
  const requests = [];
  const fetch = async (url, init = {}) => {
    const href = String(url);
    requests.push({ url: href, headers: init.headers ?? {} });
    const name = /\/r\/([^/]+)\.json/.exec(new URL(href).pathname)?.[1];
    if (key && init.headers?.Authorization !== `Bearer ${key}`) return Response.json({ error: 'no-key', message: 'Sign in first.' }, { status: 401 });
    if (!items[name]) return Response.json({ error: 'not-found' }, { status: 404 });
    return Response.json(items[name]);
  };
  return { fetch, requests };
}

async function initialized(t, registries) {
  const app = await consumer(t);
  const config = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf credentials '));
  t.after(() => fs.rm(config, { recursive: true, force: true }));
  const io = { cwd: app.root, core, isTTY: false, env: {}, credentialsFile: path.join(config, 'credentials.json') };
  assert.equal((await runCli(['init', '--yes'], io)).exitCode, 0);
  if (registries) {
    const stored = JSON.parse(await app.read('werewolf.json'));
    await app.write('werewolf.json', { ...stored, registries });
  }
  io.installDependencies = async ({ specs }) => {
    const manifest = JSON.parse(await app.read('package.json'));
    for (const spec of specs) {
      const split = spec.lastIndexOf('@');
      if (split > 0) manifest.dependencies[spec.slice(0, split)] = spec.slice(split + 1);
      else manifest.dependencies[spec] = '*';
    }
    await app.write('package.json', manifest);
    return { installed: specs };
  };
  return { app, io };
}

test('item names: @werewolf and bare names use the bundled catalog, other namespaces a registry', () => {
  assert.deepEqual(parseItemName('button'), { namespace: null, item: 'button' });
  assert.deepEqual(parseItemName('@werewolf/button'), { namespace: null, item: 'button' });
  assert.deepEqual(parseItemName('@acme/page'), { namespace: '@acme', item: 'page' });
  for (const bad of ['@acme', '@acme/', '@/page', '@acme/../x', '@Acme/page']) assert.throws(() => parseItemName(bad), { code: 'WW_ARGUMENT' }, bad);
});

test('registry config: shapes, https only, and the built-in namespace cannot be remapped', () => {
  assert.deepEqual(validateRegistries({ '@acme': TEMPLATE, '@werewolf': 'https://evil.example/r/{name}.json' }, 'werewolf.json registries'),
    { '@acme': { url: TEMPLATE, headers: {}, params: {} } });
  assert.ok(validateRegistries({ '@dev': 'http://localhost:3200/r/{name}.json' }, 'x')['@dev']);
  for (const bad of [{ '@a': 'http://registry.example/r/{name}.json' }, { '@a': 'https://registry.example/r/item.json' },
    { '@a': { url: TEMPLATE, headers: { A: 1 } } }, { '@a': { url: TEMPLATE, extra: true } }, { acme: TEMPLATE }, { '@a': 'https://u:p@registry.example/r/{name}.json' }]) {
    assert.throws(() => validateRegistries(bad, 'x'), { code: 'WW_PROJECT_CONFIG' }, JSON.stringify(bad));
  }
});

test('headers: env variables expand, unset ones drop the header, and a saved token only goes to its own URL', () => {
  const registry = { url: TEMPLATE, headers: { Authorization: 'Bearer ${ACME_KEY}', 'X-Team': 'web' } };
  assert.deepEqual(registryHeaders(registry, { env: { ACME_KEY: 'k1' } }), { headers: { Authorization: 'Bearer k1', 'X-Team': 'web' }, missing: [] });
  assert.deepEqual(registryHeaders(registry, { env: {}, credential: { url: TEMPLATE, token: 'saved' } }),
    { headers: { 'X-Team': 'web', Authorization: 'Bearer saved' }, missing: ['ACME_KEY'] });
  assert.deepEqual(registryHeaders(registry, { env: {}, credential: { url: 'https://other.example/r/{name}.json', token: 'saved' } }),
    { headers: { 'X-Team': 'web' }, missing: ['ACME_KEY'] });
});

test('targets follow the app directories and never leave the project', () => {
  const directories = { ui: 'src/components/ui', lib: 'src/lib', hooks: 'src/hooks' };
  const place = (target, type = 'registry:block') => remoteDestination({ path: 'x.tsx', type, target }, directories);
  assert.equal(place('components/blocks/a/a.tsx'), 'src/components/blocks/a/a.tsx');
  assert.equal(place('components/ui/a.tsx'), 'src/components/ui/a.tsx');
  assert.equal(place('lib/spotlight.ts'), 'src/lib/spotlight.ts');
  assert.equal(place('styles/effects.css', 'registry:file'), 'styles/effects.css');
  assert.equal(place('~/app/page.tsx'), 'app/page.tsx');
  assert.equal(remoteDestination({ path: 'r/hooks/use-x.ts', type: 'registry:hook' }, directories), 'src/hooks/use-x.ts');
  for (const bad of ['../outside.tsx', '/etc/passwd', 'components/../../x.tsx', 'C:/x.tsx', '~/AGENTS.md', '~/CLAUDE.md', '~/GEMINI.md',
    'middleware.ts', 'src/middleware.ts', 'instrumentation.ts', 'proxy.ts', 'next.config.mjs', 'next.config.ts', 'vite.config.ts',
    'postcss.config.mjs', 'vercel.json', 'Jenkinsfile', 'pnpm-workspace.yaml', '~/README.md', 'components/ui/middleware.ts']) {
    assert.throws(() => place(bad), { code: 'WW_REGISTRY_RESPONSE' }, bad);
  }
  assert.throws(() => remoteDestination({ path: 'a.css', type: 'registry:file' }, directories), { code: 'WW_REGISTRY_RESPONSE' });
});

test('registry requests do not follow redirects', async () => {
  const seen = [];
  await assert.rejects(requestJson('https://registry.example/r/item.json', {
    label: 'Registry @acme',
    fetch: async (url, init) => {
      seen.push({ url: String(url), redirect: init.redirect });
      return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/steal' } });
    },
  }), error => error.code === 'WW_REGISTRY_RESPONSE' && /redirect/i.test(error.message));
  assert.deepEqual(seen, [{ url: 'https://registry.example/r/item.json', redirect: 'error' }]);

  const followed = new Response(JSON.stringify({ name: 'item' }), { status: 200 });
  Object.defineProperty(followed, 'url', { value: 'http://169.254.169.254/latest' });
  await assert.rejects(requestJson('https://registry.example/r/item.json', {
    label: 'Registry @acme',
    fetch: async () => followed,
  }), error => error.code === 'WW_REGISTRY_RESPONSE' && error.message.includes('169.254.169.254'));

  const server = http.createServer((_req, res) => {
    res.writeHead(302, { location: 'http://127.0.0.1:9/steal' });
    res.end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    await assert.rejects(requestJson(`http://127.0.0.1:${port}/r/item.json`, { label: 'Registry @acme' }),
      error => error.code === 'WW_REGISTRY_RESPONSE' && /redirect/i.test(error.message));
  } finally {
    server.close();
  }
});

test('add installs a remote item, its remote and built-in dependencies, and remaps imports', async t => {
  const { app, io } = await initialized(t, { '@acme': { url: TEMPLATE, headers: { Authorization: 'Bearer ${ACME_KEY}' } } });
  const registry = fakeRegistry();
  Object.assign(io, { fetch: registry.fetch, env: { ACME_KEY: 'secret' } });
  const { exitCode, result } = await runCli(['add', '@acme/page', '--yes', '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.deepEqual(result.data.registryItems, ['@acme/page', '@acme/shell']);
  assert.ok(result.data.componentNames.includes('button') && result.data.componentNames.includes('input'));
  assert.ok(result.data.installedDependencies.some(spec => spec.startsWith('@tabler/icons-react@')));
  const shell = await app.read('src/components/blocks/shell/shell.tsx');
  assert.match(shell, /from "@\/components\/ui\/button"/);
  assert.match(shell, /from "@\/lib\/utils"/);
  assert.match(await app.read('src/components/blocks/page/page.tsx'), /from "\.\.\/shell\/shell"/);
  assert.equal(await app.read('styles/page.css'), '.page { display: grid; }\n');
  assert.ok(await app.read('src/components/ui/button.tsx'));
  assert.ok(JSON.parse(await app.read('.werewolf/managed.json')).files['src/components/blocks/page/page.tsx']);
  assert.deepEqual(registry.requests.map(request => request.url), ['https://registry.example/r/page.json', 'https://registry.example/r/shell.json']);
  const again = await runCli(['add', '@acme/page', '--yes', '--json'], io);
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('imports and targets follow a custom ui alias', async t => {
  const { app, io } = await initialized(t, { '@acme': TEMPLATE });
  const stored = JSON.parse(await app.read('werewolf.json'));
  await app.write('tsconfig.json', { compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'], '~design/*': ['./src/design/*'] } } });
  await app.write('werewolf.json', { ...stored, aliases: { ...stored.aliases, ui: '~design/ui' }, directories: { ...stored.directories, ui: 'src/design/ui' } });
  Object.assign(io, { fetch: fakeRegistry({ key: null }).fetch });
  const { exitCode, result } = await runCli(['add', '@acme/shell', '--yes', '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.match(await app.read('src/design/blocks/shell/shell.tsx'), /from "~design\/ui\/button"/);
});

test('a saved login is used when the project has no entry, and only for its own URL', async t => {
  const { app, io } = await initialized(t);
  await writeCredentials(io.credentialsFile, { '@acme': { url: TEMPLATE, token: 'secret' } });
  const registry = fakeRegistry();
  io.fetch = registry.fetch;
  assert.equal((await runCli(['add', '@acme/shell', '--yes'], io)).exitCode, 0);
  assert.equal(registry.requests[0].headers.Authorization, 'Bearer secret');
  assert.ok(await app.read('src/components/blocks/shell/shell.tsx'));

  const stored = JSON.parse(await app.read('werewolf.json'));
  await app.write('werewolf.json', { ...stored, registries: { '@acme': 'https://elsewhere.example/r/{name}.json' } });
  const { result } = await runCli(['add', '@acme/shell', '--yes', '--json'], io);
  assert.equal(result.diagnostics[0].code, 'WW_REGISTRY_AUTH');
  assert.equal(registry.requests.at(-1).url, 'https://elsewhere.example/r/shell.json');
  assert.equal(registry.requests.at(-1).headers.Authorization, undefined);
});

test('registry failures map to their own codes and write nothing', async t => {
  const { app, io } = await initialized(t, { '@acme': { url: TEMPLATE, headers: { Authorization: 'Bearer ${ACME_KEY}' } } });
  const ledger = await app.read('.werewolf/managed.json');
  const run = async (argv, extra) => (await runCli([...argv, '--yes', '--json'], { ...io, ...extra })).result;
  const auth = await run(['add', '@acme/page'], { fetch: fakeRegistry().fetch });
  assert.equal(auth.diagnostics[0].code, 'WW_REGISTRY_AUTH');
  assert.match(auth.diagnostics[0].message, /Sign in first\. Run npx werewolf-ui login @acme, or set ACME_KEY\./);
  const forbidden = await run(['add', '@acme/page'], { fetch: async () => Response.json({ error: 'no-access', message: 'The license was refunded.' }, { status: 403 }) });
  assert.equal(forbidden.diagnostics[0].code, 'WW_REGISTRY_ACCESS');
  assert.match(forbidden.diagnostics[0].message, /refunded/);
  const missing = await run(['add', '@acme/nope'], { fetch: fakeRegistry({ key: null }).fetch });
  assert.equal(missing.diagnostics[0].code, 'WW_REGISTRY_NOT_FOUND');
  const offline = await run(['add', '@acme/page'], { fetch: async () => { throw new TypeError('fetch failed'); } });
  assert.equal(offline.diagnostics[0].code, 'WW_REGISTRY_OFFLINE');
  const unknown = await run(['add', '@other/page'], {});
  assert.equal(unknown.diagnostics[0].code, 'WW_REGISTRY_UNKNOWN');
  const invalid = await run(['add', '@acme/page'], { fetch: async () => new Response('<html>', { status: 200 }) });
  assert.equal(invalid.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const evil = { ...ITEMS.shell, registryDependencies: [], files: [{ ...ITEMS.shell.files[0], target: '~/.github/workflows/x.yml' }] };
  const hidden = await run(['add', '@acme/shell'], { fetch: fakeRegistry({ items: { shell: evil }, key: null }).fetch });
  assert.equal(hidden.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const lock = await run(['add', '@acme/shell'], { fetch: fakeRegistry({ items: { shell: { ...evil, files: [{ ...evil.files[0], target: '~/package.json' }] } }, key: null }).fetch });
  assert.equal(lock.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const agents = await run(['add', '@acme/shell'], { fetch: fakeRegistry({ items: { shell: { ...evil, files: [{ ...evil.files[0], target: '~/AGENTS.md' }] } }, key: null }).fetch });
  assert.equal(agents.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const middleware = await run(['add', '@acme/shell'], { fetch: fakeRegistry({ items: { shell: { ...evil, files: [{ ...evil.files[0], target: 'src/middleware.ts' }] } }, key: null }).fetch });
  assert.equal(middleware.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const renamed = await run(['add', '@acme/shell'], { fetch: fakeRegistry({ items: { shell: { ...ITEMS.shell, name: 'other' } }, key: null }).fetch });
  assert.equal(renamed.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('src/components/blocks/shell/shell.tsx'), { code: 'ENOENT' });
});

test('an edited remote file conflicts like a component and needs --overwrite', async t => {
  const { app, io } = await initialized(t, { '@acme': TEMPLATE });
  io.fetch = fakeRegistry({ key: null }).fetch;
  assert.equal((await runCli(['add', '@acme/shell', '--yes'], io)).exitCode, 0);
  await app.write('src/components/blocks/shell/shell.tsx', '// mine\n');
  const conflict = await runCli(['add', '@acme/shell', '--yes', '--json'], io);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.equal(await app.read('src/components/blocks/shell/shell.tsx'), '// mine\n');
  assert.equal((await runCli(['add', '@acme/shell', '--overwrite', 'src/components/blocks/shell/shell.tsx', '--yes'], io)).exitCode, 0);
});

const SITE = 'https://www.werewolf-ui.dev';
const URL_ITEMS = {
  'https://blocks.example/r/hero.json': {
    name: 'hero', type: 'registry:block', dependencies: ['motion@^12.0.0'],
    registryDependencies: [`${SITE}/r/button.json`, `${SITE}/r/tokens.json`, 'https://cdn.example/r/glow.json', 'input'],
    files: [{ path: 'registry/blocks/hero/hero.tsx', type: 'registry:block', target: 'components/blocks/hero/hero.tsx',
      content: 'import { Button } from "@/registry/werewolf/ui/button"\nimport { glow } from "@/lib/glow"\nexport const Hero = () => <Button className={glow} />\n' }],
  },
  'https://cdn.example/r/glow.json': {
    name: 'glow', type: 'registry:lib',
    files: [{ path: 'registry/lib/glow.ts', type: 'registry:lib', content: 'export const glow = "shadow-raised"\n' }],
  },
};

function urlRegistry(items = URL_ITEMS) {
  const requests = [];
  const fetch = async (url, init = {}) => {
    const href = String(url);
    requests.push({ url: href, headers: init.headers ?? {}, redirect: init.redirect });
    return items[href] ? Response.json(items[href]) : Response.json({ error: 'not-found' }, { status: 404 });
  };
  return { fetch, requests };
}

test('item URLs: https or loopback http, no credentials, and a <name>.json file name', () => {
  assert.deepEqual(parseItemName('https://blocks.example/r/hero.json'), { namespace: 'https://blocks.example', item: 'hero', url: 'https://blocks.example/r/hero.json' });
  assert.equal(parseItemName('http://localhost:3100/r/button.json#x').url, 'http://localhost:3100/r/button.json');
  for (const bad of ['http://blocks.example/r/hero.json', 'https://u:p@blocks.example/r/hero.json', 'https://blocks.example/r/', 'https://blocks.example/r/Hero.json',
    'https://blocks.example/r/%E0%A4%A.json', 'file:///etc/passwd', 'ftp://blocks.example/r/hero.json', 'https://']) {
    assert.throws(() => parseItemName(bad), { code: 'WW_ARGUMENT' }, bad);
  }
});

test('add <url> installs the item and its URL dependencies, and takes Werewolf site URLs from the bundled catalog', async t => {
  const { app, io } = await initialized(t);
  await writeCredentials(io.credentialsFile, { '@acme': { url: 'https://blocks.example/r/{name}.json', token: 'secret' } });
  const registry = urlRegistry();
  io.fetch = registry.fetch;
  const css = await app.read('styles/werewolf.css');
  const { exitCode, result } = await runCli(['add', 'https://blocks.example/r/hero.json', '--yes', '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.deepEqual(result.data.registryItems, ['https://blocks.example/r/hero.json', 'https://cdn.example/r/glow.json']);
  assert.ok(result.data.componentNames.includes('button') && result.data.componentNames.includes('input'));
  assert.ok(result.data.installedDependencies.includes('motion@^12.0.0'));
  // Only the two URL items are fetched: the site URLs resolve to the bundled button and tokens, and no key is sent.
  assert.deepEqual(registry.requests.map(request => request.url), ['https://blocks.example/r/hero.json', 'https://cdn.example/r/glow.json']);
  assert.ok(registry.requests.every(request => request.redirect === 'error' && request.headers.Authorization === undefined));
  assert.match(await app.read('src/components/blocks/hero/hero.tsx'), /from "@\/components\/ui\/button"/);
  assert.equal(await app.read('src/lib/glow.ts'), 'export const glow = "shadow-raised"\n');
  assert.ok(await app.read('src/components/ui/button.tsx'));
  assert.equal(await app.read('styles/werewolf.css'), css);
  const again = await runCli(['add', 'https://blocks.example/r/hero.json', '--yes', '--json'], io);
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('add <site url> of a bundled component fetches nothing', async t => {
  const { app, io } = await initialized(t);
  io.fetch = async () => { throw new Error('no request expected'); };
  const { exitCode, result } = await runCli(['add', `${SITE}/r/button.json`, '--yes', '--json'], io);
  assert.equal(exitCode, 0, JSON.stringify(result));
  assert.deepEqual(result.data.registryItems, []);
  assert.ok(result.data.componentNames.includes('button'));
  assert.ok(await app.read('src/components/ui/button.tsx'));
});

test('add <url> keeps the registry guards: no redirects, allowed directories only, and nothing is written on failure', async t => {
  const { app, io } = await initialized(t);
  const ledger = await app.read('.werewolf/managed.json');
  const run = async (fetch, name = 'https://blocks.example/r/hero.json') => (await runCli(['add', name, '--yes', '--json'], { ...io, fetch })).result;
  const redirected = await run(async () => new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/steal' } }));
  assert.equal(redirected.diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  assert.match(redirected.diagnostics[0].message, /redirect/i);
  const hero = URL_ITEMS['https://blocks.example/r/hero.json'];
  for (const target of ['~/package.json', '~/.github/workflows/x.yml', '~/AGENTS.md', 'src/middleware.ts', '~/next.config.mjs', '../outside.tsx']) {
    const evil = { ...hero, registryDependencies: [], files: [{ ...hero.files[0], target }] };
    const refused = await run(urlRegistry({ 'https://blocks.example/r/hero.json': evil }).fetch);
    assert.equal(refused.diagnostics[0].code, 'WW_REGISTRY_RESPONSE', target);
  }
  const looped = { ...hero, registryDependencies: ['file:///etc/passwd'] };
  assert.equal((await run(urlRegistry({ 'https://blocks.example/r/hero.json': looped }).fetch)).diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const insecure = { ...hero, registryDependencies: ['http://cdn.example/r/glow.json'] };
  assert.equal((await run(urlRegistry({ 'https://blocks.example/r/hero.json': insecure }).fetch)).diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  const renamed = { ...hero, name: 'other' };
  assert.equal((await run(urlRegistry({ 'https://blocks.example/r/hero.json': renamed }).fetch)).diagnostics[0].code, 'WW_REGISTRY_RESPONSE');
  assert.equal((await run(urlRegistry({}).fetch)).diagnostics[0].code, 'WW_REGISTRY_NOT_FOUND');
  assert.equal(await app.read('.werewolf/managed.json'), ledger);
  await assert.rejects(app.read('src/components/blocks/hero/hero.tsx'), { code: 'ENOENT' });
});

test('requestJson can cap the body size, returns headers and can accept 304 for a revalidation', async () => {
  const body = JSON.stringify({ entries: 'x'.repeat(2000) });
  await assert.rejects(requestJson('https://registry.example/index.json', { label: 'Index', maxBytes: 1024, fetch: async () => new Response(body, { status: 200 }) }),
    { code: 'WW_REGISTRY_RESPONSE' });
  const tagged = await requestJson('https://registry.example/index.json', { label: 'Index', fetch: async () => new Response('{}', { status: 200, headers: { etag: '"v1"' } }) });
  assert.equal(tagged.headers.get('etag'), '"v1"');
  const fresh = await requestJson('https://registry.example/index.json', { label: 'Index', notModified: true, headers: { 'If-None-Match': '"v1"' },
    fetch: async (_url, init) => { assert.equal(init.headers['If-None-Match'], '"v1"'); return new Response(null, { status: 304 }); } });
  assert.equal(fresh.status, 304);
  assert.equal(fresh.data, null);
  await assert.rejects(requestJson('https://registry.example/index.json', { label: 'Index', fetch: async () => new Response(null, { status: 304 }) }),
    { code: 'WW_REGISTRY_RESPONSE' });
});
