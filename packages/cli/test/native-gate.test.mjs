import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kotlinEnumCase, publicType, swiftEnumCase } from '../../core/src/native/mapping/naming.mjs';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const iosRoot = path.join(repoRoot, 'packages/cli/consumers/native/ios');
const androidRoot = path.join(repoRoot, 'packages/cli/consumers/native/android');

test('the native gate skips a missing toolchain and the fixtures list every native component', async () => {
  const result = spawnSync(process.execPath, ['scripts/native-gate.mjs'], {
    cwd: repoRoot,
    env: { ...process.env, WW_NATIVE_SKIP: '1', WW_NATIVE_REGENERATE: '0' },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /skip: iOS toolchain not found/);
  assert.match(result.stdout, /skip: Android toolchain not found/);
  assert.doesNotMatch(result.stdout, /swiftc -typecheck passed/);
  assert.doesNotMatch(result.stdout, /compileDebugKotlin passed/);

  const specs = await nativeSpecs();
  assert.ok(specs.length > 0);
  const packageSwift = await readFile(path.join(iosRoot, 'Package.swift'), 'utf8');
  assert.match(packageSwift, /\.iOS\(\.v16\)/);
  const gradle = await readFile(path.join(androidRoot, 'build.gradle.kts'), 'utf8');
  assert.match(gradle, /minSdk = 24/);
  assert.match(gradle, /androidx\.compose:compose-bom:/);
  assert.doesNotMatch(gradle, /androidx\.compose\.material/);
  const workflow = await readFile(path.join(repoRoot, '.github/workflows/native.yml'), 'utf8');
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /macos-latest/);
  assert.match(workflow, /ubuntu-latest/);
  assert.match(workflow, /pull_request:\n {4}paths:/);
  assert.match(workflow, /push:\n {4}branches: \[main\]\n {4}paths:/);

  const iosGallery = await readFile(path.join(iosRoot, 'Sources/Gallery.swift'), 'utf8');
  const androidGallery = await readFile(path.join(androidRoot, 'src/main/kotlin/dev/werewolfui/gallery/Gallery.kt'), 'utf8');
  assert.doesNotMatch(androidGallery, /androidx\.compose\.material/);
  assert.match(iosGallery, /WerewolfColorMode\.light/);
  assert.match(iosGallery, /WerewolfColorMode\.dark/);
  assert.match(androidGallery, /darkTheme = false/);
  assert.match(androidGallery, /darkTheme = true/);

  const iosRuntime = await readdir(path.join(iosRoot, 'Sources/Generated/Runtime'));
  const androidRuntime = await readdir(path.join(androidRoot, 'src/main/kotlin/dev/werewolfui/runtime'));
  for (const name of ['WerewolfTheme.swift', 'WerewolfModifiers.swift', 'WerewolfFonts.swift', 'WerewolfIcons.swift']) {
    assert.ok(iosRuntime.includes(name), name);
  }
  for (const name of ['WerewolfTheme.kt', 'WerewolfModifiers.kt', 'WerewolfFonts.kt', 'WerewolfIcons.kt']) {
    assert.ok(androidRuntime.includes(name), name);
  }
  for (const name of ['WerewolfTokens.swift', 'WerewolfDark.swift', 'WerewolfLight.swift']) {
    await readFile(path.join(iosRoot, 'Sources/Generated/Tokens', name), 'utf8');
  }
  for (const name of ['WerewolfTokens.kt', 'WerewolfDark.kt', 'WerewolfLight.kt']) {
    await readFile(path.join(androidRoot, 'src/main/kotlin/dev/werewolfui/tokens', name), 'utf8');
  }

  for (const spec of specs) {
    const typeName = publicType(spec.name);
    const variants = enumValues(spec, 'variant');
    const sizes = enumValues(spec, 'size');
    if (spec.native.status.ios) {
      const source = await readFile(path.join(iosRoot, 'Sources/Generated/Components', `${typeName}.swift`), 'utf8');
      assert.match(source, new RegExp(`^public struct ${typeName}\\b`, 'm'));
      const section = gallerySection(iosGallery, spec.name);
      assert.match(section, new RegExp(`\\b${typeName}\\b`));
      for (const variant of variants) assert.ok(hasSwiftCase(section, `${typeName}Variant`, swiftEnumCase(variant)), `${spec.name} ios variant ${variant}`);
      for (const size of sizes) assert.ok(hasSwiftCase(section, `${typeName}Size`, swiftEnumCase(size)), `${spec.name} ios size ${size}`);
    }
    if (spec.native.status.android) {
      const source = await readFile(path.join(androidRoot, 'src/main/kotlin/dev/werewolfui', `${typeName}.kt`), 'utf8');
      assert.match(source, new RegExp(`^fun ${typeName}\\(`, 'm'));
      const section = gallerySection(androidGallery, spec.name);
      assert.match(section, new RegExp(`\\b${typeName}\\b`));
      for (const variant of variants) assert.ok(section.includes(`${typeName}Variant.${kotlinEnumCase(variant)}`), `${spec.name} android variant ${variant}`);
      for (const size of sizes) assert.ok(section.includes(`${typeName}Size.${kotlinEnumCase(size)}`), `${spec.name} android size ${size}`);
    }
  }
});

test('a required native platform without its toolchain fails instead of skipping', () => {
  const result = spawnSync(process.execPath, ['scripts/native-gate.mjs'], {
    cwd: repoRoot,
    env: { ...process.env, WW_NATIVE_SKIP: '1', WW_NATIVE_REGENERATE: '0', WW_NATIVE_REQUIRE: 'ios' },
    encoding: 'utf8',
  });
  assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stderr, /iOS toolchain not found, and this run requires it/);
  assert.doesNotMatch(result.stdout, /skip: iOS toolchain not found/);
});

test('a run builds only the platforms it names, and naming none still checks nothing silently', () => {
  const gate = (env) => spawnSync(process.execPath, ['scripts/native-gate.mjs'], {
    cwd: repoRoot,
    env: { ...process.env, WW_NATIVE_SKIP: '1', WW_NATIVE_REGENERATE: '0', ...env },
    encoding: 'utf8',
  });
  const ios = gate({ WW_NATIVE_PLATFORMS: 'ios' });
  assert.equal(ios.status, 0, ios.stderr);
  assert.match(ios.stdout, /skip: iOS toolchain not found/);
  assert.match(ios.stdout, /android: left out by WW_NATIVE_PLATFORMS/);
  const none = gate({ WW_NATIVE_PLATFORMS: 'none' });
  assert.equal(none.status, 0, none.stderr);
  assert.match(none.stdout, /ios: left out by WW_NATIVE_PLATFORMS[^]*android: left out by WW_NATIVE_PLATFORMS/);
  const contradiction = gate({ WW_NATIVE_PLATFORMS: 'ios', WW_NATIVE_REQUIRE: 'android' });
  assert.equal(contradiction.status, 1);
  assert.match(contradiction.stderr, /WW_NATIVE_REQUIRE lists android, but WW_NATIVE_PLATFORMS leaves it out/);
  const typo = gate({ WW_NATIVE_PLATFORMS: 'andriod' });
  assert.equal(typo.status, 1);
  assert.match(typo.stderr, /Unknown platform "andriod" in WW_NATIVE_PLATFORMS/);
});

test('each platform is compiled by one native runner and one consumer layout', async () => {
  const native = await readFile(path.join(repoRoot, '.github/workflows/native.yml'), 'utf8');
  assert.match(native, /WW_NATIVE_PLATFORMS: \$\{\{ matrix\.require \}\}/);
  const consumers = await readFile(path.join(repoRoot, '.github/workflows/consumers.yml'), 'utf8');
  const [, smoke, matrix] = consumers.split(/^ {2}(?:smoke|consumers):$/m);
  assert.match(smoke, /WW_NATIVE_REQUIRE: android/);
  assert.equal(matrix.match(/native: android/g)?.length, 1);
  assert.match(matrix, /WW_NATIVE_REQUIRE: \$\{\{ matrix\.native \}\}/);
  for (const text of [native, consumers]) {
    const caches = text.match(/ cache: .*/g) ?? [];
    assert.ok(caches.length > 0);
    for (const line of caches) assert.match(line, /github\.event_name != 'workflow_dispatch'/, 'Publish takes no dependency cache');
  }
});

test('publish waits for the native gate and each native runner requires its toolchain', async () => {
  const native = await readFile(path.join(repoRoot, '.github/workflows/native.yml'), 'utf8');
  assert.match(native, /workflow_call:/);
  assert.match(native, /os: macos-latest, require: ios/);
  assert.match(native, /os: ubuntu-latest, require: android/);
  assert.match(native, /WW_NATIVE_REQUIRE: \$\{\{ matrix\.require \}\}/);
  const publish = await readFile(path.join(repoRoot, '.github/workflows/publish.yml'), 'utf8');
  assert.match(publish, /uses: \.\/\.github\/workflows\/native\.yml/);
  assert.match(publish, /needs: \[pack, gate, platforms, native\]/);
});

async function nativeSpecs() {
  const directory = path.join(repoRoot, 'components');
  const names = (await readdir(directory)).filter((name) => name.endsWith('.spec.json')).sort();
  const specs = [];
  for (const name of names) {
    const spec = JSON.parse(await readFile(path.join(directory, name), 'utf8'));
    const status = spec.native?.status;
    if (status && (typeof status.ios === 'string' || typeof status.android === 'string')) specs.push(spec);
  }
  return specs;
}

function enumValues(spec, prop) {
  if (spec.native?.deferred?.props?.includes(prop)) return [];
  const values = spec.props?.[prop]?.type === 'enum' ? spec.props[prop].values : [];
  const deferred = new Set(spec.native?.deferred?.[prop] ?? []);
  return values.filter((value) => !deferred.has(value));
}

function gallerySection(source, name) {
  const marker = `werewolf:gallery=${name}`;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, marker);
  const rest = source.slice(start + marker.length);
  const next = rest.indexOf('werewolf:gallery=');
  return next === -1 ? rest : rest.slice(0, next);
}

function hasSwiftCase(section, typeName, caseName) {
  return section.includes(`${typeName}.${caseName}`) || section.includes(`${typeName}.\`${caseName}\``);
}
