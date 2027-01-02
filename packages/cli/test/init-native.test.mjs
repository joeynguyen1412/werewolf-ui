import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCore } from '../../core/src/index.mjs';
import { runCli } from '../src/run.mjs';
import { consumer } from './helpers/consumer.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const TOKEN_NAMES = { ios: ['WerewolfDark.swift', 'WerewolfLight.swift', 'WerewolfTokens.swift'], android: ['WerewolfDark.kt', 'WerewolfLight.kt', 'WerewolfTokens.kt'] };

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf native init ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const write = async (relativePath, contents = '') => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  return { root, write, read: relativePath => fs.readFile(path.join(root, relativePath), 'utf8') };
}

const invoke = (app, args = [], io = {}) => runCli(['init', '--yes', '--json', ...args], { cwd: app.root, core, isTTY: false, env: {}, ...io });

async function snapshot(root) {
  const files = {};
  for (const name of await fs.readdir(root, { recursive: true })) {
    const file = path.join(root, name);
    if ((await fs.lstat(file)).isFile()) files[name.split(path.sep).join('/')] = (await fs.readFile(file)).toString('base64');
  }
  return files;
}

async function runtimeSources(platform) {
  const extension = platform === 'ios' ? '.swift' : '.kt';
  const directory = fileURLToPath(new URL(`../../core/src/native/runtime/${platform}/`, import.meta.url));
  const names = (await fs.readdir(directory)).filter(name => name.endsWith(extension)).sort();
  const files = [];
  for (const name of names) files.push({ name, content: await fs.readFile(path.join(directory, name), 'utf8') });
  return files;
}

function choicesFrom(document) {
  const choices = {};
  for (const [field, token] of Object.entries(document.seed)) {
    if (!field.startsWith('$') && token && typeof token === 'object' && Object.hasOwn(token, '$value')) choices[field] = token.$value;
  }
  return choices;
}

function placed(directory, folder, names) {
  return names.map(name => `${directory}/${folder}/${name}`);
}

async function assertTokens(app, platform, directory, folder, seedDocument, colorMode) {
  const rendered = await core.renderTokens({ seed: choicesFrom(seedDocument), platforms: [platform], colorMode });
  for (const name of TOKEN_NAMES[platform]) {
    const artifact = rendered.find(file => file.path === `${platform}/${name}`);
    assert.ok(artifact, name);
    assert.equal(await app.read(`${directory}/${folder}/${name}`), artifact.content);
  }
}

async function assertLedger(app, generated) {
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  assert.equal(ledger.schemaVersion, 1);
  assert.deepEqual(Object.keys(ledger).sort(), ['files', 'schemaVersion']);
  for (const file of generated) {
    const bytes = await fs.readFile(path.join(app.root, ...file.split('/')));
    assert.equal(ledger.files[file], createHash('sha256').update(bytes).digest('hex'), file);
  }
  assert.equal(ledger.files['werewolf.json'], undefined);
  assert.equal(ledger.files['tokens/seed.json'], undefined);
  assert.equal(Object.keys(ledger.files).length, generated.length);
}

test('init --platform ios writes config, seed, tokens and runtime, then repeats with no writes', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', '// swift-tools-version: 5.9\nlet package = Package(name: "App")\n');
  const first = await invoke(app, ['--platform', 'ios']);
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  const config = JSON.parse(await app.read('werewolf.json'));
  assert.equal(config.schemaVersion, 1);
  assert.deepEqual(config.platforms, ['ios']);
  assert.equal(config.seed, 'tokens/seed.json');
  assert.equal(config.colorMode, 'light');
  assert.deepEqual(config.native, { ios: { directory: 'Sources/Generated' } });
  assert.equal(config.framework, undefined);
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  assert.deepEqual(seed, core.getInitAssets().seed);
  const runtime = await runtimeSources('ios');
  assert.ok(runtime.some(file => file.name === 'WerewolfTheme.swift'));
  const generated = [
    ...placed('Sources/Generated', 'Tokens', TOKEN_NAMES.ios),
    ...placed('Sources/Generated', 'Runtime', runtime.map(file => file.name)),
  ];
  await assertTokens(app, 'ios', 'Sources/Generated', 'Tokens', seed, 'light');
  for (const file of runtime) assert.equal(await app.read(`Sources/Generated/Runtime/${file.name}`), file.content);
  await assertLedger(app, generated);
  const listed = first.result.data.files;
  assert.ok(listed.every(file => file.platform === 'ios' && file.action === 'created'));
  assert.deepEqual(listed.map(file => file.path).sort(), ['werewolf.json', 'tokens/seed.json', '.werewolf/managed.json', ...generated].sort());
  await assert.rejects(app.read('AGENTS.md'), { code: 'ENOENT' });
  await assert.rejects(app.read('styles/werewolf.css'), { code: 'ENOENT' });
  await assert.rejects(app.read('Sources/Generated/json/dark.tokens.json'), { code: 'ENOENT' });
  await assert.rejects(app.read('Sources/Generated/json/werewolf.resolver.json'), { code: 'ENOENT' });
  const before = await snapshot(app.root);
  const second = await invoke(app, ['--platform', 'ios']);
  assert.equal(second.exitCode, 0, JSON.stringify(second.result));
  assert.deepEqual(second.result.data.changedFiles, []);
  assert.ok(second.result.data.files.every(file => file.platform === 'ios' && file.action === 'unchanged'));
  assert.deepEqual(second.result.data.files.map(file => file.path), listed.map(file => file.path));
  assert.deepEqual(await snapshot(app.root), before);
});

test('an existing seed is kept byte for byte and the token files follow it', async t => {
  const app = await fixture(t);
  await app.write('App.xcodeproj/project.pbxproj', '');
  const document = JSON.parse(await fs.readFile(new URL('../../../tokens/fixtures/seed.violet.json', import.meta.url), 'utf8'));
  document.$extensions = { owner: 'app' };
  const bytes = '\uFEFF' + JSON.stringify(document, null, 4).replaceAll('\n', '\r\n') + '\r\n';
  await app.write('tokens/seed.json', bytes);
  const result = await invoke(app, ['--platform', 'ios']);
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  assert.equal(await app.read('tokens/seed.json'), bytes);
  assert.equal(result.result.data.files.find(file => file.path === 'tokens/seed.json').action, 'unchanged');
  await assertTokens(app, 'ios', 'Sources/Generated', 'Tokens', document, 'light');
  assert.equal(JSON.parse(await app.read('werewolf.json')).native.ios.directory, 'Sources/Generated');
});

test('several Xcode projects write nothing until --project selects one', async t => {
  const app = await fixture(t);
  await app.write('App.xcodeproj/project.pbxproj', '');
  await app.write('Other.xcodeproj/project.pbxproj', '');
  const before = await snapshot(app.root);
  const ambiguous = await invoke(app, ['--platform', 'ios']);
  assert.equal(ambiguous.exitCode, 2);
  assert.equal(ambiguous.result.diagnostics[0].code, 'WW_PROJECT_AMBIGUOUS');
  assert.match(ambiguous.result.diagnostics[0].message, /--project/);
  assert.deepEqual(await snapshot(app.root), before);
  const selected = await invoke(app, ['--platform', 'ios', '--project', 'Other.xcodeproj']);
  assert.equal(selected.exitCode, 0, JSON.stringify(selected.result));
  assert.equal(JSON.parse(await app.read('werewolf.json')).native.ios.directory, 'Sources/Generated');
  const wrong = await invoke(app, ['--platform', 'android', '--project', 'Other.xcodeproj']);
  assert.equal(wrong.exitCode, 2);
  assert.equal(wrong.result.diagnostics[0].code, 'WW_ARGUMENT');
});

test('android init uses the Gradle namespace, rewrites packages, and keeps a stored directory', async t => {
  const app = await fixture(t);
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.example.app"\n}\n');
  const detected = await invoke(app, ['--platform', 'android']);
  assert.equal(detected.exitCode, 0, JSON.stringify(detected.result));
  const config = JSON.parse(await app.read('werewolf.json'));
  assert.deepEqual(config.platforms, ['android']);
  assert.deepEqual(config.native.android, { directory: 'src/main/kotlin/com/example/app', package: 'com.example.app' });
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  const rendered = await core.renderTokens({ seed: choicesFrom(seed), platforms: ['android'], colorMode: 'light' });
  const tokens = await app.read('src/main/kotlin/com/example/app/tokens/WerewolfTokens.kt');
  assert.equal(tokens, rendered.find(file => file.path === 'android/WerewolfTokens.kt').content.replaceAll('package dev.werewolfui.tokens', 'package com.example.app.tokens'));
  assert.doesNotMatch(tokens, /package dev\.werewolfui\.tokens/);
  const theme = await runtimeSources('android');
  const themeSource = theme.find(file => file.name === 'WerewolfTheme.kt').content
    .replaceAll('package dev.werewolfui.runtime', 'package com.example.app.runtime')
    .replaceAll('import dev.werewolfui.tokens', 'import com.example.app.tokens')
    .replaceAll('import dev.werewolfui.runtime', 'import com.example.app.runtime');
  assert.equal(await app.read('src/main/kotlin/com/example/app/runtime/WerewolfTheme.kt'), themeSource);
  assert.ok(detected.result.data.files.every(file => file.platform === 'android'));
  const runtime = await runtimeSources('android');
  for (const file of runtime) {
    assert.doesNotMatch(await app.read(`src/main/kotlin/com/example/app/runtime/${file.name}`), /\bdev\.werewolfui\.(?:tokens|runtime)\b/, `${file.name} keeps a qualified dev.werewolfui name`);
  }
  await assertLedger(app, [
    ...placed('src/main/kotlin/com/example/app', 'tokens', TOKEN_NAMES.android),
    ...placed('src/main/kotlin/com/example/app', 'runtime', runtime.map(file => file.name)),
  ]);

  const stored = await fixture(t);
  await stored.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.example.app"\n}\n');
  await stored.write('werewolf.json', {
    schemaVersion: 1,
    platforms: ['android'],
    seed: 'theme/seed.json',
    colorMode: 'dark',
    native: { android: { directory: 'theme/android', package: 'com.acme.app' } },
  });
  await stored.write('theme/seed.json', JSON.stringify(core.getInitAssets().seed, null, 2) + '\n');
  const kept = await invoke(stored, ['--platform', 'android']);
  assert.equal(kept.exitCode, 0, JSON.stringify(kept.result));
  const next = JSON.parse(await stored.read('werewolf.json'));
  assert.equal(next.seed, 'theme/seed.json');
  assert.equal(next.colorMode, 'dark');
  assert.deepEqual(next.native.android, { directory: 'theme/android', package: 'com.acme.app' });
  assert.match(await stored.read('theme/android/runtime/WerewolfTheme.kt'), /package com\.acme\.app\.runtime/);
  assert.match(await stored.read('theme/android/tokens/WerewolfDark.kt'), /package com\.acme\.app\.tokens/);
  await assert.rejects(stored.read('src/main/kotlin/com/example/app/tokens/WerewolfTokens.kt'), { code: 'ENOENT' });
});

test('a Gradle app with no namespace uses dev.werewolfui and copies catalog bytes', async t => {
  const app = await fixture(t);
  await app.write('build.gradle', 'plugins {\n    id \'com.android.application\'\n}\n');
  const result = await invoke(app, ['--platform', 'android']);
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  assert.deepEqual(JSON.parse(await app.read('werewolf.json')).native.android, {
    directory: 'src/main/kotlin/dev/werewolfui', package: 'dev.werewolfui',
  });
  const seed = JSON.parse(await app.read('tokens/seed.json'));
  await assertTokens(app, 'android', 'src/main/kotlin/dev/werewolfui', 'tokens', seed, 'light');
  for (const file of await runtimeSources('android')) {
    assert.equal(await app.read(`src/main/kotlin/dev/werewolfui/runtime/${file.name}`), file.content);
  }
});

test('a manifest package is used when the build script has no namespace', async t => {
  const app = await fixture(t);
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\n');
  await app.write('src/main/AndroidManifest.xml', '<manifest package="com.example.app"></manifest>\n');
  const result = await invoke(app, ['--platform', 'android']);
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  assert.equal(JSON.parse(await app.read('werewolf.json')).native.android.package, 'com.example.app');
  assert.match(await app.read('src/main/kotlin/com/example/app/tokens/WerewolfLight.kt'), /package com\.example\.app\.tokens/);
});

test('a library module and a multi-module root wait for --module or --cwd', async t => {
  const library = await fixture(t);
  await library.write('build.gradle.kts', 'plugins {\n    alias(libs.plugins.android.library)\n}\n');
  await library.write('app/build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.example.app"\n}\n');
  const rejected = await invoke(library, ['--platform', 'android']);
  assert.equal(rejected.exitCode, 2);
  assert.equal(rejected.result.diagnostics[0].code, 'WW_NATIVE_PROJECT');
  await assert.rejects(library.read('werewolf.json'), { code: 'ENOENT' });
  const selected = await invoke(library, ['--platform', 'android', '--module', 'app']);
  assert.equal(selected.exitCode, 0, JSON.stringify(selected.result));
  assert.equal(JSON.parse(await library.read('app/werewolf.json')).native.android.package, 'com.example.app');
  assert.match(await library.read('app/src/main/kotlin/com/example/app/tokens/WerewolfLight.kt'), /package com\.example\.app\.tokens/);
  await assert.rejects(library.read('werewolf.json'), { code: 'ENOENT' });
  const root = await fixture(t);
  await root.write('settings.gradle.kts', 'include(":app")\n');
  await root.write('build.gradle.kts', 'plugins {\n    id("com.android.application") version "9.2.1" apply false\n}\n');
  await root.write('app/build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\n');
  const ambiguous = await invoke(root, ['--platform', 'android']);
  assert.equal(ambiguous.exitCode, 2);
  assert.equal(ambiguous.result.diagnostics[0].code, 'WW_PROJECT_AMBIGUOUS');
  await assert.rejects(root.read('werewolf.json'), { code: 'ENOENT' });
  const module = await invoke(root, ['--platform', 'android', '--module', 'app']);
  assert.equal(module.exitCode, 0, JSON.stringify(module.result));
  assert.equal(JSON.parse(await root.read('app/werewolf.json')).native.android.package, 'dev.werewolfui');
  await assert.rejects(root.read('werewolf.json'), { code: 'ENOENT' });
});

test('a web project keeps its config and gains the native section', async t => {
  const app = await consumer(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.example.app"\n}\n');
  assert.equal((await invoke(app)).exitCode, 0);
  const css = await app.read('src/index.css');
  const agents = await app.read('AGENTS.md');
  const seed = await app.read('tokens/seed.json');
  const cursor = await app.read('.cursor/rules/werewolf.mdc');
  const web = JSON.parse(await app.read('werewolf.json'));
  web.registries = { '@acme': { url: 'https://acme.example/r/{name}.json' } };
  const stored = '\uFEFF' + JSON.stringify(web, null, 2).replaceAll('\n', '\r\n') + '\r\n';
  await app.write('werewolf.json', stored);
  const ios = await invoke(app, ['--platform', 'ios']);
  assert.equal(ios.exitCode, 0, JSON.stringify(ios.result));
  const afterIos = await app.read('werewolf.json');
  assert.ok(afterIos.startsWith('\uFEFF'));
  assert.ok(afterIos.includes('\r\n'));
  const merged = JSON.parse(afterIos.replace(/^\uFEFF/, ''));
  assert.equal(merged.framework, web.framework);
  assert.equal(merged.css, web.css);
  assert.equal(merged.output, web.output);
  assert.equal(merged.packageManager, web.packageManager);
  assert.deepEqual(merged.aliases, web.aliases);
  assert.deepEqual(merged.directories, web.directories);
  assert.equal(merged.colorMode, web.colorMode);
  assert.deepEqual(merged.registries, web.registries);
  assert.deepEqual(merged.platforms, ['web', 'ios']);
  assert.deepEqual(merged.native, { ios: { directory: 'Sources/Generated' } });
  assert.equal(await app.read('src/index.css'), css);
  assert.equal(await app.read('AGENTS.md'), agents);
  assert.equal(await app.read('tokens/seed.json'), seed);
  assert.equal(await app.read('.cursor/rules/werewolf.mdc'), cursor);
  assert.equal(ios.result.data.files.find(file => file.path === 'tokens/seed.json').action, 'unchanged');
  const android = await invoke(app, ['--platform', 'android']);
  assert.equal(android.exitCode, 0, JSON.stringify(android.result));
  const both = JSON.parse((await app.read('werewolf.json')).replace(/^\uFEFF/, ''));
  assert.deepEqual(both.platforms, ['web', 'ios', 'android']);
  assert.equal(both.native.ios.directory, 'Sources/Generated');
  assert.equal(both.native.android.package, 'com.example.app');
  assert.equal(await app.read('src/index.css'), css);
  const again = await invoke(app, ['--platform', 'ios']);
  assert.deepEqual(again.result.data.changedFiles, []);
});

test('re-init rewrites token and runtime files and leaves components in the configured folder', async t => {
  const ios = await fixture(t);
  await ios.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await invoke(ios, ['--platform', 'ios'])).exitCode, 0);
  const button = 'public struct WerewolfButton: View { var body: some View { Text("owned") } }\n';
  const badge = 'public struct WerewolfBadge: View {}\n';
  const outside = 'let app = "owned"\n';
  const stray = 'let note = "leave this file"\n';
  await ios.write('Sources/Generated/WerewolfButton.swift', button);
  await ios.write('Sources/Generated/Components/WerewolfBadge.swift', badge);
  await ios.write('Sources/App.swift', outside);
  await ios.write('Sources/Generated/Tokens/Notes.swift', stray);
  const again = await invoke(ios, ['--platform', 'ios']);
  assert.equal(again.exitCode, 0, JSON.stringify(again.result));
  assert.equal(await ios.read('Sources/Generated/WerewolfButton.swift'), button);
  assert.equal(await ios.read('Sources/Generated/Components/WerewolfBadge.swift'), badge);
  assert.equal(await ios.read('Sources/App.swift'), outside);
  assert.equal(await ios.read('Sources/Generated/Tokens/Notes.swift'), stray);
  assert.ok(again.result.data.files.every(file => ['werewolf.json', 'tokens/seed.json', '.werewolf/managed.json'].includes(file.path)
    || /^Sources\/Generated\/(Tokens|Runtime)\/[^/]+$/.test(file.path)));
  assert.ok(again.result.data.files.every(file => !file.path.endsWith('WerewolfButton.swift') && !file.path.endsWith('WerewolfBadge.swift') && !file.path.endsWith('Notes.swift')));
  const refused = await invoke(ios, ['--platform', 'ios', '--overwrite', 'Sources/Generated/WerewolfButton.swift']);
  assert.equal(refused.exitCode, 2);
  assert.equal(refused.result.diagnostics[0].code, 'WW_WRITE_PLAN');
  assert.equal(await ios.read('Sources/Generated/WerewolfButton.swift'), button);

  const android = await fixture(t);
  await android.write('build.gradle', 'plugins {\n    id \'com.android.application\'\n}\n');
  assert.equal((await invoke(android, ['--platform', 'android'])).exitCode, 0);
  const component = 'package dev.werewolfui\n\nfun WerewolfButton() {}\n';
  await android.write('src/main/kotlin/dev/werewolfui/WerewolfButton.kt', component);
  const rerun = await invoke(android, ['--platform', 'android']);
  assert.equal(rerun.exitCode, 0, JSON.stringify(rerun.result));
  assert.equal(await android.read('src/main/kotlin/dev/werewolfui/WerewolfButton.kt'), component);
  assert.ok(rerun.result.data.files.every(file => ['werewolf.json', 'tokens/seed.json', '.werewolf/managed.json'].includes(file.path)
    || /^src\/main\/kotlin\/dev\/werewolfui\/(tokens|runtime)\/[^/]+$/.test(file.path)));
});

test('edited runtime files conflict, --yes does not overwrite them, and config paths cannot be overwritten', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await invoke(app, ['--platform', 'ios'])).exitCode, 0);
  const edited = '// consumer edit\n' + await app.read('Sources/Generated/Runtime/WerewolfTheme.swift');
  await app.write('Sources/Generated/Runtime/WerewolfTheme.swift', edited);
  const before = await snapshot(app.root);
  const conflict = await invoke(app, ['--platform', 'ios']);
  assert.equal(conflict.exitCode, 1);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.ok(conflict.result.diagnostics[0].details.conflicts.some(item => item.path === 'Sources/Generated/Runtime/WerewolfTheme.swift'));
  assert.deepEqual(await snapshot(app.root), before);
  const restored = await invoke(app, ['--platform', 'ios', '--overwrite', 'Sources/Generated/Runtime/WerewolfTheme.swift']);
  assert.equal(restored.exitCode, 0, JSON.stringify(restored.result));
  assert.equal(await app.read('Sources/Generated/Runtime/WerewolfTheme.swift'), (await runtimeSources('ios')).find(file => file.name === 'WerewolfTheme.swift').content);
  const blocked = await invoke(app, ['--platform', 'ios', '--overwrite', 'werewolf.json']);
  assert.equal(blocked.exitCode, 2);
  assert.equal(blocked.result.diagnostics[0].code, 'WW_WRITE_PLAN');
  const seedBlocked = await invoke(app, ['--platform', 'ios', '--overwrite', 'tokens/seed.json']);
  assert.equal(seedBlocked.exitCode, 2);
  assert.equal(seedBlocked.result.diagnostics[0].code, 'WW_WRITE_PLAN');
});

test('a project with no native marker writes nothing', async t => {
  const empty = await fixture(t);
  await empty.write('README.md', 'Geist is mentioned here, and so is JetBrains Mono.\n');
  const missing = await invoke(empty, ['--platform', 'ios']);
  assert.equal(missing.exitCode, 2);
  assert.equal(missing.result.diagnostics[0].code, 'WW_NATIVE_PROJECT');
  await assert.rejects(empty.read('werewolf.json'), { code: 'ENOENT' });
  const web = await consumer(t);
  const before = await snapshot(web.root);
  const rejected = await invoke(web, ['--platform', 'android']);
  assert.equal(rejected.exitCode, 2);
  assert.equal(rejected.result.diagnostics[0].code, 'WW_NATIVE_PROJECT');
  assert.deepEqual(await snapshot(web.root), before);
});

test('an unknown platform fails before the project is read', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  const before = await snapshot(app.root);
  const bad = await runCli(['init', '--platform', 'desktop', '--yes', '--json'], { cwd: app.root, core, isTTY: false, env: {} });
  assert.equal(bad.exitCode, 2);
  assert.equal(bad.result.diagnostics[0].code, 'WW_PLATFORM');
  assert.deepEqual(await snapshot(app.root), before);
  const absent = await runCli(['init', '--platform', 'desktop', '--cwd', '/missing-werewolf-native-init', '--json'], { cwd: '/', core, isTTY: false, env: {} });
  assert.equal(absent.result.diagnostics[0].code, 'WW_PLATFORM');
  const web = await invoke(app, ['--platform', 'web']);
  assert.equal(web.result.diagnostics[0].code, 'WW_PROJECT_ROOT');
  await assert.rejects(app.read('werewolf.json'), { code: 'ENOENT' });
  const bare = await runCli(['init', '--platform', '--json'], { cwd: app.root, core, isTTY: false, env: {} });
  assert.equal(bare.exitCode, 2);
  assert.equal(bare.result.diagnostics[0].code, 'WW_ARGUMENT');
});

test('color mode follows the flag and a later flag that differs conflicts', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  const dark = await invoke(app, ['--platform', 'ios', '--color-mode', 'dark']);
  assert.equal(dark.exitCode, 0, JSON.stringify(dark.result));
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'dark');
  assert.equal(dark.result.data.colorMode.value, 'dark');
  assert.equal(dark.result.data.colorMode.source, 'flag');
  const kept = await invoke(app, ['--platform', 'ios']);
  assert.deepEqual(kept.result.data.changedFiles, []);
  assert.equal(JSON.parse(await app.read('werewolf.json')).colorMode, 'dark');
  const before = await snapshot(app.root);
  const conflict = await invoke(app, ['--platform', 'ios', '--color-mode', 'light']);
  assert.equal(conflict.exitCode, 1);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.match(conflict.result.diagnostics[0].message, /werewolf\.json/);
  assert.deepEqual(await snapshot(app.root), before);
});

test('missing Geist and JetBrains Mono prints how to add them with the OFL text and adds no font files', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  await app.write('README.md', 'The docs already say Geist and JetBrains Mono.\n');
  let stdout = '';
  const text = await runCli(['init', '--platform', 'ios', '--yes'], {
    cwd: app.root, core, isTTY: false, env: {}, stdout: { write: chunk => { stdout += chunk; } }, stderr: { write: () => {} },
  });
  assert.equal(text.exitCode, 0, JSON.stringify(text.result));
  assert.match(stdout, /Geist/);
  assert.match(stdout, /JetBrains Mono/);
  assert.match(stdout, /SIL OPEN FONT LICENSE Version 1.1/);
  assert.match(stdout, /not sold by themselves/);
  assert.match(stdout, /Xcode/);
  assert.match(stdout, /res\/font/);
  assert.doesNotMatch(stdout, /\u2014/);
  const json = await invoke(app, ['--platform', 'ios']);
  assert.equal(json.result.data.changedFiles.length, 0);
  const hint = (json.result.data.hints ?? []).join('\n');
  assert.match(hint, /SIL OPEN FONT LICENSE Version 1.1/);
  const fonts = [];
  for (const name of await fs.readdir(app.root, { recursive: true })) {
    if (/\.(ttf|otf|woff2?|ttc)$/i.test(name) || /(^|\/)OFL\.txt$/i.test(name)) fonts.push(name);
  }
  assert.deepEqual(fonts, []);

  const installed = await fixture(t);
  await installed.write('Package.swift', 'let package = Package(name: "App")\n');
  await installed.write('Fonts/Geist-Regular.otf', 'font');
  let quiet = '';
  const withGeist = await runCli(['init', '--platform', 'ios', '--yes'], {
    cwd: installed.root, core, isTTY: false, env: {}, stdout: { write: chunk => { quiet += chunk; } }, stderr: { write: () => {} },
  });
  assert.equal(withGeist.exitCode, 0, JSON.stringify(withGeist.result));
  assert.match(quiet, /JetBrains Mono was not found/);
  assert.match(quiet, /SIL OPEN FONT LICENSE Version 1.1/);
  assert.doesNotMatch(quiet, /Geist/);
  assert.equal(await installed.read('Fonts/Geist-Regular.otf'), 'font');

  const mono = await fixture(t);
  await mono.write('Package.swift', 'let package = Package(name: "App")\n');
  await mono.write('Fonts/JetBrainsMono-Regular.ttf', 'font');
  let sansOnly = '';
  const withMono = await runCli(['init', '--platform', 'ios', '--yes'], {
    cwd: mono.root, core, isTTY: false, env: {}, stdout: { write: chunk => { sansOnly += chunk; } }, stderr: { write: () => {} },
  });
  assert.equal(withMono.exitCode, 0, JSON.stringify(withMono.result));
  assert.match(sansOnly, /Geist was not found/);
  assert.doesNotMatch(sansOnly, /JetBrains Mono/);
  assert.equal(await mono.read('Fonts/JetBrainsMono-Regular.ttf'), 'font');

  const both = await fixture(t);
  await both.write('Package.swift', 'let package = Package(name: "App")\n');
  await both.write('Fonts/Geist-Regular.otf', 'font');
  await both.write('Fonts/JetBrainsMono-Regular.ttf', 'font');
  let silent = '';
  const complete = await runCli(['init', '--platform', 'ios', '--yes'], {
    cwd: both.root, core, isTTY: false, env: {}, stdout: { write: chunk => { silent += chunk; } }, stderr: { write: () => {} },
  });
  assert.equal(complete.exitCode, 0, JSON.stringify(complete.result));
  assert.doesNotMatch(silent, /was not found/);
  assert.doesNotMatch(silent, /SIL OPEN FONT LICENSE Version 1.1/);
});

test('help and the CLI reference describe native init', async () => {
  const { exitCode, result } = await runCli(['init', '--help']);
  assert.equal(exitCode, 0);
  assert.match(result.data.help, /--platform ios\|android/);
  assert.match(result.data.help, /--project/);
  assert.match(result.data.help, /--module/);
  const docs = await fs.readFile(new URL('../../../docs/cli.md', import.meta.url), 'utf8');
  assert.match(docs, /npx werewolf-ui init --platform ios --project App\.xcodeproj/);
  assert.match(docs, /npx werewolf-ui init --platform android --module app/);
  assert.match(docs, /Geist/);
  assert.match(docs, /JetBrains Mono/);
  assert.match(docs, /SIL Open Font License/);
  assert.doesNotMatch(docs, /\u2014/);
});
