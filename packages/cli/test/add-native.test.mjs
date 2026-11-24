import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createCore } from '../../core/src/index.mjs';
import { runCli } from '../src/run.mjs';

const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });
const manifest = JSON.parse(await fs.readFile(new URL('../../core/data/manifest.json', import.meta.url), 'utf8'));

function catalogComponent(platform, fileName) {
  const file = manifest.native[platform].components.find(item => item.path.endsWith(`/${fileName}`));
  assert.ok(file, fileName);
  return file.content;
}

function rewritePackage(content, packageName) {
  return packageName === 'dev.werewolfui' ? content : content.replaceAll('dev.werewolfui', packageName);
}

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf native add ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const write = async (relativePath, contents = '') => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, typeof contents === 'string' ? contents : JSON.stringify(contents, null, 2) + '\n');
  };
  return { root, write, read: relativePath => fs.readFile(path.join(root, relativePath), 'utf8') };
}

const run = (app, args, io = {}) => runCli(args, { cwd: app.root, core, isTTY: false, env: {}, ...io });
const init = (app, args = []) => run(app, ['init', '--yes', '--json', ...args]);
const add = (app, args, io) => run(app, ['add', ...args, '--yes', '--json'], io);

async function snapshot(root) {
  const files = {};
  for (const name of await fs.readdir(root, { recursive: true })) {
    const file = path.join(root, name);
    if ((await fs.lstat(file)).isFile()) files[name.split(path.sep).join('/')] = (await fs.readFile(file)).toString('base64');
  }
  return files;
}

test('add --platform ios writes the Swift component into the configured folder', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await init(app, ['--platform', 'ios'])).exitCode, 0);
  const tokens = await app.read('Sources/Generated/Tokens/WerewolfTokens.swift');
  let installs = 0;
  const first = await add(app, ['button', 'switch', '--platform', 'ios'], {
    installDependencies: () => { installs += 1; throw new Error('npm should not run'); },
  });
  assert.equal(first.exitCode, 0, JSON.stringify(first.result));
  assert.equal(installs, 0);
  assert.equal(await app.read('Sources/Generated/WerewolfButton.swift'), catalogComponent('ios', 'WerewolfButton.swift'));
  assert.equal(await app.read('Sources/Generated/WerewolfSwitch.swift'), catalogComponent('ios', 'WerewolfSwitch.swift'));
  assert.equal(await app.read('Sources/Generated/Tokens/WerewolfTokens.swift'), tokens);
  await assert.rejects(app.read('Sources/Generated/Tokens/WerewolfButton.swift'), { code: 'ENOENT' });
  const ledger = JSON.parse(await app.read('.werewolf/managed.json'));
  const button = ledger.files['Sources/Generated/WerewolfButton.swift'];
  assert.deepEqual(Object.keys(button).sort(), ['hash', 'platform']);
  assert.equal(button.platform, 'ios');
  assert.equal(button.hash, createHash('sha256').update(await app.read('Sources/Generated/WerewolfButton.swift')).digest('hex'));
  assert.equal(ledger.files['Sources/Generated/WerewolfSwitch.swift'].platform, 'ios');
  assert.equal(typeof ledger.files['Sources/Generated/Tokens/WerewolfTokens.swift'], 'string');
  const again = await add(app, ['button', '--platform', 'ios']);
  assert.equal(again.exitCode, 0, JSON.stringify(again.result));
  assert.deepEqual(again.result.data.changedFiles, []);
  const bundled = await add(app, ['@werewolf/button', '--platform', 'ios']);
  assert.equal(bundled.exitCode, 0, JSON.stringify(bundled.result));
  assert.deepEqual(bundled.result.data.changedFiles, []);
  const owned = await app.read('Sources/Generated/WerewolfButton.swift');
  assert.equal((await init(app, ['--platform', 'ios'])).exitCode, 0, 'init after add');
  assert.equal(await app.read('Sources/Generated/WerewolfButton.swift'), owned);
  assert.equal(JSON.parse(await app.read('.werewolf/managed.json')).files['Sources/Generated/WerewolfButton.swift'].platform, 'ios');
});

test('an edited native component conflicts until its path is overwritten', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await init(app, ['--platform', 'ios'])).exitCode, 0);
  assert.equal((await add(app, ['button', '--platform', 'ios'])).exitCode, 0);
  const edited = `// owned\n${await app.read('Sources/Generated/WerewolfButton.swift')}`;
  await app.write('Sources/Generated/WerewolfButton.swift', edited);
  const before = await snapshot(app.root);
  const conflict = await add(app, ['button', '--platform', 'ios']);
  assert.equal(conflict.exitCode, 1);
  assert.equal(conflict.result.diagnostics[0].code, 'WW_CONFLICT');
  assert.match(conflict.result.diagnostics[0].message, /Sources\/Generated\/WerewolfButton\.swift/);
  assert.deepEqual(await snapshot(app.root), before);
  const restored = await add(app, ['button', '--platform', 'ios', '--overwrite', 'Sources/Generated/WerewolfButton.swift']);
  assert.equal(restored.exitCode, 0, JSON.stringify(restored.result));
  assert.equal(await app.read('Sources/Generated/WerewolfButton.swift'), catalogComponent('ios', 'WerewolfButton.swift'));
  const blocked = await add(app, ['button', '--platform', 'ios', '--overwrite', 'werewolf.json']);
  assert.equal(blocked.exitCode, 2);
  assert.equal(blocked.result.diagnostics[0].code, 'WW_WRITE_PLAN');
});

test('add --platform android writes Kotlin into the package directory', async t => {
  const app = await fixture(t);
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\nandroid {\n    namespace = "com.example.app"\n}\n');
  assert.equal((await init(app, ['--platform', 'android'])).exitCode, 0);
  let installs = 0;
  const result = await add(app, ['button', '--platform', 'android'], {
    installDependencies: () => { installs += 1; throw new Error('npm should not run'); },
  });
  assert.equal(result.exitCode, 0, JSON.stringify(result.result));
  assert.equal(installs, 0);
  const written = await app.read('src/main/kotlin/com/example/app/WerewolfButton.kt');
  assert.equal(written, rewritePackage(catalogComponent('android', 'WerewolfButton.kt'), 'com.example.app'));
  assert.match(written, /package com\.example\.app\b/);
  assert.doesNotMatch(written, /package dev\.werewolfui\b/);
  assert.equal(JSON.parse(await app.read('.werewolf/managed.json')).files['src/main/kotlin/com/example/app/WerewolfButton.kt'].platform, 'android');
  await assert.rejects(app.read('src/main/kotlin/com/example/app/tokens/WerewolfButton.kt'), { code: 'ENOENT' });
});

test('a component without native status fails with its status and deferred list', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await init(app, ['--platform', 'ios'])).exitCode, 0);
  const before = await snapshot(app.root);
  const result = await add(app, ['breadcrumb', '--platform', 'ios']);
  assert.equal(result.exitCode, 2);
  assert.equal(result.result.diagnostics[0].code, 'WW_NATIVE_UNSUPPORTED');
  assert.match(result.result.diagnostics[0].message, /breadcrumb/);
  assert.match(result.result.diagnostics[0].message, /ios/);
  assert.match(result.result.diagnostics[0].message, /Status: none/);
  assert.match(result.result.diagnostics[0].message, /Deferred: none/);
  assert.equal(result.result.diagnostics[0].details.status, 'none');
  assert.deepEqual(result.result.diagnostics[0].details.deferred, {});
  assert.deepEqual(await snapshot(app.root), before);
});

test('--platform with an unconfigured remote registry writes nothing', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  assert.equal((await init(app, ['--platform', 'ios'])).exitCode, 0);
  const before = await snapshot(app.root);
  let fetched = 0;
  const named = await add(app, ['@acme/button', '--platform', 'ios'], { fetch: () => { fetched += 1; throw new Error('fetched'); } });
  assert.equal(named.exitCode, 2);
  assert.equal(named.result.diagnostics[0].code, 'WW_REGISTRY_UNKNOWN');
  assert.equal(fetched, 0);
  assert.deepEqual(await snapshot(app.root), before);
});

test('native add before init writes nothing', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  const before = await snapshot(app.root);
  const result = await add(app, ['button', '--platform', 'ios']);
  assert.equal(result.exitCode, 1);
  assert.equal(result.result.diagnostics[0].code, 'WW_NOT_INITIALIZED');
  assert.deepEqual(await snapshot(app.root), before);
  const missing = await add(app, ['button', '--platform', 'desktop']);
  assert.equal(missing.exitCode, 2);
  assert.equal(missing.result.diagnostics[0].code, 'WW_PLATFORM');
});

test('help and the CLI reference describe native add', async () => {
  const { exitCode, result } = await runCli(['add', '--help']);
  assert.equal(exitCode, 0);
  assert.match(result.data.help, /--platform ios\|android/);
  const docs = await fs.readFile(new URL('../../../docs/cli.md', import.meta.url), 'utf8');
  assert.match(docs, /npx werewolf-ui add button --platform ios/);
  assert.match(docs, /npx werewolf-ui add button --platform android/);
  assert.match(docs, /WW_NATIVE_UNSUPPORTED/);
  assert.match(docs, /Status/);
  assert.match(docs, /[Dd]eferred/);
  assert.doesNotMatch(docs, /\u2014/);
});

test('add list --platform installs the Checkbox its selection mark needs', async t => {
  for (const [platform, marker, folder, extension] of [['ios', 'Package.swift', 'Sources/Generated', 'swift'], ['android', null, 'src/main/kotlin/dev/werewolfui', 'kt']]) {
    const app = await fixture(t);
    if (platform === 'ios') await app.write(marker, 'let package = Package(name: "App")\n');
    else {
      await app.write('settings.gradle.kts', 'rootProject.name = "app"\n');
      await app.write('build.gradle.kts', 'plugins { id("com.android.application") }\nandroid { namespace = "dev.example.app" }\n');
      await app.write('src/main/AndroidManifest.xml', '<manifest package="dev.example.app" />\n');
    }
    assert.equal((await init(app, ['--platform', platform])).exitCode, 0);
    const directory = JSON.parse(await app.read('werewolf.json')).native[platform].directory;
    const result = await add(app, ['list', '--platform', platform]);
    assert.equal(result.exitCode, 0, JSON.stringify(result.result));
    assert.deepEqual(result.result.data.componentNames, ['list', 'checkbox']);
    assert.ok((await app.read(`${directory}/WerewolfList.${extension}`)).length > 0, platform);
    assert.ok((await app.read(`${directory}/WerewolfCheckbox.${extension}`)).length > 0, platform);
    void folder;
  }
});
