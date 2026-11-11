import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { detectNativeProject } from '../src/native-project.mjs';
import { validateConfig } from '../src/project-config.mjs';
import { detectProject } from '../src/project.mjs';
import { consumer } from './helpers/consumer.mjs';

async function fixture(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf native project ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const write = async (relativePath, contents = '') => {
    const file = path.join(root, relativePath);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, contents);
  };
  return { root, write };
}

test('a SwiftPM package is the directory that contains Package.swift', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', '// swift-tools-version: 5.9\nlet package = Package(name: "App")\n');
  await app.write('Sources/App.swift', '');
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios' }), {
    root: app.root, platform: 'ios', kind: 'swiftpm', marker: 'Package.swift',
  });
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'android' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'web' }), { code: 'WW_PLATFORM', exitCode: 2 });
  await assert.rejects(detectNativeProject({ cwd: app.root }), { code: 'WW_PLATFORM', exitCode: 2 });
});

test('an Xcode project is a directory in the selected folder whose name ends in .xcodeproj', async t => {
  const app = await fixture(t);
  await app.write('App.xcodeproj/project.pbxproj', '');
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios' }), {
    root: app.root, platform: 'ios', kind: 'xcode', marker: 'App.xcodeproj',
  });
});

test('one Xcode project wins over a Package.swift beside it', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  await app.write('App.xcodeproj/project.pbxproj', '');
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios' }), {
    root: app.root, platform: 'ios', kind: 'xcode', marker: 'App.xcodeproj',
  });
});

test('two Xcode projects stay ambiguous and name --project', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  await app.write('App.xcodeproj/project.pbxproj', '');
  await app.write('Other.xcodeproj/project.pbxproj', '');
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'ios' }), error => {
    assert.equal(error.code, 'WW_PROJECT_AMBIGUOUS');
    assert.equal(error.exitCode, 2);
    assert.match(error.message, /App\.xcodeproj/);
    assert.match(error.message, /Other\.xcodeproj/);
    assert.match(error.message, /--project <path>/);
    return true;
  });
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios', project: 'Other.xcodeproj' }), {
    root: app.root, platform: 'ios', kind: 'xcode', marker: 'Other.xcodeproj',
  });
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'ios', project: 'Missing.xcodeproj' }), error => {
    assert.equal(error.code, 'WW_PROJECT_AMBIGUOUS');
    assert.match(error.message, /App\.xcodeproj/);
    assert.match(error.message, /Other\.xcodeproj/);
    return true;
  });
});

test('a Gradle app module has a build script and is not a multi-module root', async t => {
  const app = await fixture(t);
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\n');
  await app.write('settings.gradle.kts', '/* include(":hidden") */\nrootProject.name = "demo"\n// include(":library")\n');
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'android' }), {
    root: app.root, platform: 'android', kind: 'gradle', marker: 'build.gradle.kts',
  });
  const groovy = await fixture(t);
  await groovy.write('build.gradle', "plugins {\n    id 'com.android.application'\n}\n");
  await groovy.write('settings.gradle', 'rootProject.name = "demo"\nincludeBuild("build-logic")\n');
  assert.deepEqual(await detectNativeProject({ cwd: groovy.root, platform: 'android' }), {
    root: groovy.root, platform: 'android', kind: 'gradle', marker: 'build.gradle',
  });
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'ios' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
  const alias = await fixture(t);
  await alias.write('build.gradle.kts', 'plugins {\n    alias(libs.plugins.android.application)\n}\n');
  assert.equal((await detectNativeProject({ cwd: alias.root, platform: 'android' })).marker, 'build.gradle.kts');
  const declared = await fixture(t);
  await declared.write('build.gradle.kts', 'plugins {\n    id("com.android.application") version "9.2.1" apply false\n}\n');
  await assert.rejects(detectNativeProject({ cwd: declared.root, platform: 'android' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
});

test('a Gradle multi-module root is rejected like a workspace root', async t => {
  const app = await fixture(t);
  await app.write('settings.gradle.kts', 'rootProject.name = "demo"\ninclude(":app")\n');
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application") version "9.2.1" apply false\n}\n');
  await app.write('app/build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\n');
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'android' }), error => {
    assert.equal(error.code, 'WW_PROJECT_AMBIGUOUS');
    assert.equal(error.exitCode, 2);
    assert.match(error.message, /multi-module root/);
    assert.match(error.message, /--cwd/);
    return true;
  });
  assert.deepEqual(await detectNativeProject({ cwd: path.join(app.root, 'app'), platform: 'android' }), {
    root: path.join(app.root, 'app'), platform: 'android', kind: 'gradle', marker: 'build.gradle.kts',
  });
  const groovy = await fixture(t);
  await groovy.write('settings.gradle', "include ':app', ':core'\n");
  await groovy.write('build.gradle', 'plugins {}\n');
  await assert.rejects(detectNativeProject({ cwd: groovy.root, platform: 'android' }), { code: 'WW_PROJECT_AMBIGUOUS', exitCode: 2 });
});

test('a library module is not an app and --module selects the application module', async t => {
  const app = await fixture(t);
  await app.write('build.gradle.kts', 'plugins {\n    alias(libs.plugins.android.library)\n}\n');
  await app.write('app/build.gradle.kts', 'plugins {\n    alias(libs.plugins.android.application)\n}\n');
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'android' }), error => {
    assert.equal(error.code, 'WW_NATIVE_PROJECT');
    assert.equal(error.exitCode, 2);
    assert.match(error.message, /library/);
    assert.match(error.message, /--module <name>/);
    return true;
  });
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'android', module: 'app' }), {
    root: path.join(app.root, 'app'), platform: 'android', kind: 'gradle', marker: 'build.gradle.kts',
  });
  await assert.rejects(detectNativeProject({ cwd: app.root, platform: 'android', module: '../app' }), { code: 'WW_PATH', exitCode: 2 });
  const onlyLibrary = await fixture(t);
  await onlyLibrary.write('build.gradle', "apply plugin: 'com.android.library'\n");
  await assert.rejects(detectNativeProject({ cwd: onlyLibrary.root, platform: 'android' }), error => {
    assert.equal(error.code, 'WW_NATIVE_PROJECT');
    assert.match(error.message, /library/);
    assert.match(error.message, /--module <name>/);
    return true;
  });
});

test('web and native markers in one directory are allowed and --platform decides', async t => {
  const app = await consumer(t);
  await app.write('Package.swift', 'let package = Package(name: "App")\n');
  await app.write('build.gradle.kts', 'plugins {\n    id("com.android.application")\n}\n');
  await app.write('werewolf.json', {
    schemaVersion: 1,
    platforms: ['web', 'ios', 'android'],
    native: {
      ios: { directory: 'Sources/Generated' },
      android: { directory: 'app/src/main/kotlin/dev/werewolfui', package: 'dev.werewolfui' },
    },
  });
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios' }), {
    root: await fs.realpath(app.root), platform: 'ios', kind: 'swiftpm', marker: 'Package.swift',
  });
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'android' }), {
    root: await fs.realpath(app.root), platform: 'android', kind: 'gradle', marker: 'build.gradle.kts',
  });
  const project = await detectProject({ cwd: app.root });
  assert.equal(project.framework, 'vite');
  assert.deepEqual(project.config.platforms, ['web', 'ios', 'android']);
  assert.deepEqual(project.config.native, {
    ios: { directory: 'Sources/Generated' },
    android: { directory: 'app/src/main/kotlin/dev/werewolfui', package: 'dev.werewolfui' },
  });
  const overridden = await detectProject({ cwd: app.root, overrides: { platforms: ['android'] } });
  assert.deepEqual(overridden.config.platforms, ['android']);
  assert.equal(overridden.config.native.android.package, 'dev.werewolfui');
});

test('a directory with no native marker throws WW_NATIVE_PROJECT', async t => {
  const app = await fixture(t);
  await app.write('README.md', 'notes\n');
  for (const platform of ['ios', 'android']) {
    await assert.rejects(detectNativeProject({ cwd: app.root, platform }), error => {
      assert.equal(error.code, 'WW_NATIVE_PROJECT');
      assert.equal(error.exitCode, 2);
      assert.match(error.message, /not searched/);
      assert.match(error.message, /[Ss]ymlink/);
      assert.match(error.message, /includeBuild/);
      return true;
    });
  }
  await assert.rejects(detectNativeProject({ cwd: path.join(app.root, 'missing'), platform: 'ios' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
  await assert.rejects(detectNativeProject({ cwd: '', platform: 'ios' }), { code: 'WW_PROJECT_ROOT', exitCode: 2 });
});

test('markers outside the selected directory are ignored', async t => {
  const app = await fixture(t);
  await app.write('Package.swift', 'let package = Package(name: "Parent")\n');
  await app.write('nested/App.xcodeproj/project.pbxproj', '');
  await app.write('app/README.md', 'selected\n');
  assert.deepEqual(await detectNativeProject({ cwd: app.root, platform: 'ios' }), {
    root: app.root, platform: 'ios', kind: 'swiftpm', marker: 'Package.swift',
  });
  await assert.rejects(detectNativeProject({ cwd: path.join(app.root, 'app'), platform: 'ios' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
  await assert.rejects(detectNativeProject({ cwd: path.join(app.root, 'nested'), platform: 'android' }), { code: 'WW_NATIVE_PROJECT', exitCode: 2 });
  assert.equal((await detectNativeProject({ cwd: path.join(app.root, 'nested'), platform: 'ios' })).kind, 'xcode');
  await fs.symlink(path.join(app.root, 'Package.swift'), path.join(app.root, 'app', 'Package.swift'));
  await assert.rejects(detectNativeProject({ cwd: path.join(app.root, 'app'), platform: 'ios' }), error => {
    assert.equal(error.code, 'WW_NATIVE_PROJECT');
    assert.match(error.message, /[Ss]ymlink/);
    return true;
  });
});

test('werewolf.json accepts platforms and native directories', () => {
  const config = {
    schemaVersion: 1,
    platforms: ['android', 'ios'],
    native: {
      ios: { directory: 'Sources/Generated' },
      android: { directory: 'app/src/main/kotlin/dev/werewolfui', package: 'dev.werewolfui.tokens' },
    },
  };
  const overrides = { platforms: ['web'], native: { ios: { directory: 'ios' } } };
  assert.equal(validateConfig(config, { stored: true }), config);
  assert.equal(validateConfig(overrides), overrides);
});

test('invalid native config fails closed', async t => {
  const cases = [
    [{ platforms: ['windows'] }, 'WW_PROJECT_CONFIG'],
    [{ platforms: [] }, 'WW_PROJECT_CONFIG'],
    [{ platforms: ['ios', 'ios'] }, 'WW_PROJECT_CONFIG'],
    [{ platforms: 'ios' }, 'WW_PROJECT_CONFIG'],
    [{ native: [] }, 'WW_PROJECT_CONFIG'],
    [{ native: { web: { directory: 'web' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { ios: {} } }, 'WW_PROJECT_CONFIG'],
    [{ native: { ios: { directory: 'ios', package: 'dev.app' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { ios: { directory: '../outside' } } }, 'WW_PATH'],
    [{ native: { ios: { directory: '/outside' } } }, 'WW_PATH'],
    [{ native: { android: { directory: 'app' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { android: { package: 'dev.werewolfui' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { android: { directory: 'app', package: 'Dev.App' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { android: { directory: 'app', package: 'dev.werewolf-ui' } } }, 'WW_PROJECT_CONFIG'],
    [{ native: { android: { directory: 'app', package: '' } } }, 'WW_PROJECT_CONFIG'],
  ];
  for (const [config, code] of cases) assert.throws(() => validateConfig(config), { code }, JSON.stringify(config));
  const app = await consumer(t);
  await app.write('werewolf.json', { schemaVersion: 1, platforms: ['windows'] });
  await assert.rejects(detectProject({ cwd: app.root }), { code: 'WW_PROJECT_CONFIG', exitCode: 2 });
});
