import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { runCli } from '../src/run.mjs';
import { writeCredentials } from '../src/credentials.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const TEMPLATE = 'https://registry.example/r/{name}.json';
const NAMESPACE = '@acme';

const SWIFT = 'import SwiftUI\n\nstruct HomeScreen: View {\n    var body: some View { Text("home") }\n}\n';
const KOTLIN = [
  'package dev.werewolfui',
  '',
  'import androidx.compose.runtime.Composable',
  'import dev.werewolfui.tokens.WerewolfTokens',
  '  import dev.werewolfui.WerewolfButton',
  '',
  '// dev.werewolfui stays in comments',
  'const val KEY = "dev.werewolfui.key"',
  '@Composable fun HomeScreen() {}',
  '',
].join('\n');

const item = (name, files, registryDependencies = []) => ({ name, type: 'registry:block', registryDependencies, files });
const file = (platform, target, content) => ({ path: `registry/native/${platform}/${path.posix.basename(target)}`, type: `registry:native-${platform}`, target, content });

const ITEMS = {
  home: item('home', [
    file('ios', 'Screens/HomeScreen.swift', SWIFT),
    file('android', 'screens/HomeScreen.kt', KOTLIN),
    { path: 'registry/blocks/home.tsx', type: 'registry:block', target: 'components/blocks/home.tsx', content: 'export const Home = () => null\n' },
  ], ['@werewolf/button']),
  'needs-breadcrumb': item('needs-breadcrumb', [file('ios', 'Screens/Breadcrumb.swift', SWIFT)], ['breadcrumb']),
  'android-only': item('android-only', [file('android', 'screens/Only.kt', KOTLIN)]),
};

function registry({ key = 'secret' } = {}) {
  const requests = [];
  const fetch = async (url, init = {}) => {
    requests.push({ url: String(url), headers: init.headers ?? {} });
    const name = /\/r\/([^/]+)\.json/.exec(new URL(String(url)).pathname)?.[1];
    if (init.headers?.Authorization !== `Bearer ${key}`) return Response.json({ error: 'no-license', message: 'Sign in first.' }, { status: 401 });
    return ITEMS[name] ? Response.json(ITEMS[name]) : Response.json({ error: 'not-found' }, { status: 404 });
  };
  return { fetch, requests };
}

async function fixture(t, { platform, signedIn = true }) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf native remote ')));
  const config = await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf credentials '));
  t.after(() => Promise.all([fs.rm(root, { recursive: true, force: true }), fs.rm(config, { recursive: true, force: true })]));
  const write = async (relativePath, contents) => {
    const target = path.join(root, relativePath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  const read = relativePath => fs.readFile(path.join(root, relativePath), 'utf8');
  if (platform === 'ios') await write('Package.swift', 'let package = Package(name: "App")\n');
  else await write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.acme.app"\n}\n');
  const credentialsFile = path.join(config, 'credentials.json');
  const io = { cwd: root, core, isTTY: false, env: {}, credentialsFile };
  assert.equal((await runCli(['init', '--yes', '--json', '--platform', platform], io)).exitCode, 0);
  await write('werewolf.json', { ...JSON.parse(await read('werewolf.json')), registries: { [NAMESPACE]: TEMPLATE } });
  if (signedIn) await writeCredentials(credentialsFile, { [NAMESPACE]: { url: TEMPLATE, token: 'secret' } });
  const snapshot = async () => {
    const files = {};
    for (const name of await fs.readdir(root, { recursive: true })) {
      const full = path.join(root, name);
      if ((await fs.lstat(full)).isFile()) files[name.split(path.sep).join('/')] = await fs.readFile(full, 'base64');
    }
    return files;
  };
  const add = (names, extra = {}) => runCli(['add', ...names, '--platform', platform, '--yes', '--json'], { ...io, ...extra });
  return { read, snapshot, add, exists: relativePath => fs.access(path.join(root, relativePath)).then(() => true, () => false) };
}

test('installs the ios files of a remote item', async t => {
  const app = await fixture(t, { platform: 'ios' });
  const { fetch, requests } = registry();
  const result = await app.add([`${NAMESPACE}/home`], { fetch, installDependencies: () => { throw new Error('npm should not run'); } });
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  assert.equal(await app.read('Sources/Generated/Screens/HomeScreen.swift'), SWIFT);
  assert.match(await app.read('Sources/Generated/WerewolfButton.swift'), /WerewolfButton/);
  assert.equal(await app.exists('Sources/Generated/Screens/HomeScreen.kt'), false);
  assert.equal(await app.exists('components/blocks/home.tsx'), false);
  assert.equal(await app.exists('Sources/Generated/screens/HomeScreen.kt'), false);
  assert.deepEqual(result.result.data.registryItems, [`${NAMESPACE}/home`]);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].headers.Authorization, 'Bearer secret');
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  assert.equal(ledger.files['Sources/Generated/Screens/HomeScreen.swift'].platform, 'ios');
  const again = await app.add([`${NAMESPACE}/home`], { fetch });
  assert.equal(again.exitCode, 0, JSON.stringify(again.result));
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('rewrites the package and imports of a Pro Kotlin file', async t => {
  const app = await fixture(t, { platform: 'android' });
  const result = await app.add([`${NAMESPACE}/home`], { fetch: registry().fetch });
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  const written = await app.read('src/main/kotlin/com/acme/app/screens/HomeScreen.kt');
  assert.equal(written, KOTLIN
    .replace('package dev.werewolfui', 'package com.acme.app')
    .replace('import dev.werewolfui.tokens.WerewolfTokens', 'import com.acme.app.tokens.WerewolfTokens')
    .replace('  import dev.werewolfui.WerewolfButton', '  import com.acme.app.WerewolfButton'));
  assert.match(written, /^\/\/ dev\.werewolfui stays in comments$/m);
  assert.match(written, /"dev\.werewolfui\.key"/);
  assert.equal(await app.exists('src/main/kotlin/com/acme/app/screens/HomeScreen.swift'), false);
  assert.match(await app.read('src/main/kotlin/com/acme/app/WerewolfButton.kt'), /^package com\.acme\.app\b/m);
});

test('writes nothing without a valid Pro license', async t => {
  for (const signedIn of [false, true]) {
    const app = await fixture(t, { platform: 'ios', signedIn });
    const before = await app.snapshot();
    const result = await app.add([`${NAMESPACE}/home`], { fetch: registry({ key: 'other' }).fetch });
    assert.equal(result.exitCode, 1, JSON.stringify(result.result));
    assert.equal(result.result.diagnostics[0].code, 'WW_REGISTRY_AUTH');
    assert.match(result.result.diagnostics[0].message, /npx werewolf-ui login @acme/);
    assert.deepEqual(await app.snapshot(), before);
  }
});

test('stops with WW_NATIVE_UNSUPPORTED when a dependency has no native output', async t => {
  const app = await fixture(t, { platform: 'ios' });
  const before = await app.snapshot();
  const result = await app.add([`${NAMESPACE}/needs-breadcrumb`], { fetch: registry().fetch });
  assert.equal(result.exitCode, 2, JSON.stringify(result.result));
  assert.equal(result.result.diagnostics[0].code, 'WW_NATIVE_UNSUPPORTED');
  assert.match(result.result.diagnostics[0].message, /breadcrumb/);
  assert.deepEqual(await app.snapshot(), before);
});

test('refuses an item with no files for the platform', async t => {
  const app = await fixture(t, { platform: 'ios' });
  const before = await app.snapshot();
  const result = await app.add([`${NAMESPACE}/android-only`], { fetch: registry().fetch });
  assert.equal(result.exitCode, 2, JSON.stringify(result.result));
  assert.equal(result.result.diagnostics[0].code, 'WW_NATIVE_UNSUPPORTED');
  assert.match(result.result.diagnostics[0].message, /android-only/);
  assert.match(result.result.diagnostics[0].message, /ios/);
  assert.deepEqual(await app.snapshot(), before);
});
