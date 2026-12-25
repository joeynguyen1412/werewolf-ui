import { spawn } from 'node:child_process';
import { access, copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCore } from '../packages/core/src/index.mjs';
import { emitKotlin } from '../packages/core/src/native/kotlin/emit.mjs';
import { emitSwift } from '../packages/core/src/native/swift/emit.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const defaultIosRoot = path.join(repoRoot, 'packages/cli/consumers/native/ios');
const defaultAndroidRoot = path.join(repoRoot, 'packages/cli/consumers/native/android');
let iosRoot = defaultIosRoot;
let androidRoot = defaultAndroidRoot;
const runtimeSource = path.join(repoRoot, 'packages/core/src/native/runtime');
const IOS_SKIP = 'skip: iOS toolchain not found. Install Xcode with the iOS 16 simulator SDK, then run this script again.';
const ANDROID_SKIP = 'skip: Android toolchain not found. Install JDK 21, an Android SDK with platform android-37.0, and keep the Gradle wrapper in the fixture, then run this script again.';

const REQUIRE_HINT = 'WW_NATIVE_REQUIRE lists the platforms that must compile here (ios, android). A required platform without its toolchain fails instead of skipping.';
const PLATFORMS_HINT = 'WW_NATIVE_PLATFORMS lists the platforms to build here (ios, android), or none. Unset builds each one whose toolchain is present.';
const LEFT_OUT = (platform) => `${platform}: left out by WW_NATIVE_PLATFORMS.`;

export function requiredPlatforms(value = process.env.WW_NATIVE_REQUIRE) {
  const names = (value ?? '').split(',').map((name) => name.trim()).filter(Boolean);
  for (const name of names) {
    if (name !== 'ios' && name !== 'android') throw new Error(`Unknown platform "${name}" in WW_NATIVE_REQUIRE. ${REQUIRE_HINT}`);
  }
  return new Set(names);
}

/** Platforms this run may build. Hosted macOS runners ship an Android SDK too, so an iOS job would build both. */
export function selectedPlatforms(value = process.env.WW_NATIVE_PLATFORMS, required = requiredPlatforms()) {
  const names = (value ?? '').split(',').map((name) => name.trim()).filter(Boolean);
  if (names.length === 0) return new Set(['ios', 'android']);
  const selected = new Set(names[0] === 'none' && names.length === 1 ? [] : names);
  for (const name of selected) {
    if (name !== 'ios' && name !== 'android') throw new Error(`Unknown platform "${name}" in WW_NATIVE_PLATFORMS. ${PLATFORMS_HINT}`);
  }
  for (const name of required) {
    if (!selected.has(name)) throw new Error(`WW_NATIVE_REQUIRE lists ${name}, but WW_NATIVE_PLATFORMS leaves it out. ${PLATFORMS_HINT}`);
  }
  return selected;
}

export async function runNativeGate({ log = console.log } = {}) {
  const required = requiredPlatforms();
  const selected = selectedPlatforms(process.env.WW_NATIVE_PLATFORMS, required);
  iosRoot = process.env.WW_NATIVE_IOS ? path.resolve(process.env.WW_NATIVE_IOS) : defaultIosRoot;
  androidRoot = process.env.WW_NATIVE_ANDROID ? path.resolve(process.env.WW_NATIVE_ANDROID) : defaultAndroidRoot;
  const core = await createCore({ dataUrl: new URL('../packages/core/data/manifest.json', import.meta.url) });
  const manifest = JSON.parse(await readFile(fileURLToPath(new URL('../packages/core/data/manifest.json', import.meta.url)), 'utf8'));
  if (process.env.WW_NATIVE_REGENERATE !== '0') await regenerate(core, manifest.dataVersion, log);
  const ios = selected.has('ios') ? await detectIos() : { available: false };
  const android = selected.has('android') ? await detectAndroid() : { available: false };
  const missing = [];
  if (required.has('ios') && !ios.available) missing.push('iOS');
  if (required.has('android') && !android.available) missing.push('Android');
  if (missing.length > 0) throw new Error(`${missing.join(' and ')} toolchain not found, and this run requires it. ${REQUIRE_HINT}`);
  const parity = iosRoot === defaultIosRoot && androidRoot === defaultAndroidRoot;
  if (!selected.has('ios')) log(LEFT_OUT('ios'));
  else if (!ios.available) log(IOS_SKIP);
  else {
    await typecheckIos(ios.sdk);
    log('ios: swiftc -typecheck passed.');
    if (parity && process.platform === 'darwin') {
      await runChartVectorsIos();
      log('ios: chart vectors passed.');
      await runRangeVectorsIos();
      log('ios: range vectors passed.');
      await runCalendarVectorsIos();
      log('ios: calendar vectors passed.');
    }
  }
  if (!selected.has('android')) log(LEFT_OUT('android'));
  else if (!android.available) log(ANDROID_SKIP);
  else {
    await compileAndroid(android);
    log('android: compileDebugKotlin passed.');
    if (parity) {
      await testAndroid(android);
      log('android: testDebugUnitTest passed.');
    }
  }
  return { exitCode: 0 };
}

async function regenerate(core, version, log) {
  const rendered = await core.renderTokens({ seed: {}, platforms: ['ios', 'android'], colorMode: 'dark' });
  await writeGenerated(path.join(iosRoot, 'Sources/Generated/Tokens'), rendered.filter((file) => file.path.startsWith('ios/')), '.swift');
  await writeGenerated(
    path.join(androidRoot, 'src/main/kotlin/dev/werewolfui/tokens'),
    rendered.filter((file) => file.path.startsWith('android/')),
    '.kt',
  );
  await copyRuntime('ios', path.join(iosRoot, 'Sources/Generated/Runtime'), '.swift');
  await copyRuntime('android', path.join(androidRoot, 'src/main/kotlin/dev/werewolfui/runtime'), '.kt');
  const iosNames = await emitComponents(core, version, 'ios', path.join(iosRoot, 'Sources/Generated/Components'), emitSwift);
  const androidNames = await emitComponents(core, version, 'android', path.join(androidRoot, 'src/main/kotlin/dev/werewolfui'), emitKotlin);
  log(`regenerated native fixtures: ${iosNames.length} ios, ${androidNames.length} android.`);
}

async function writeGenerated(directory, files, extension) {
  await mkdir(directory, { recursive: true });
  const kept = new Set();
  for (const file of files) {
    const name = path.basename(file.path);
    if (!name.endsWith(extension)) continue;
    await writeFile(path.join(directory, name), file.content);
    kept.add(name);
  }
  await removeStale(directory, kept, (name) => name.endsWith(extension));
}

async function copyRuntime(platform, directory, extension) {
  await mkdir(directory, { recursive: true });
  const source = path.join(runtimeSource, platform);
  const names = (await readdir(source)).filter((name) => name.endsWith(extension)).sort();
  const kept = new Set(names);
  for (const name of names) await copyFile(path.join(source, name), path.join(directory, name));
  await removeStale(directory, kept, (name) => name.endsWith(extension));
}

async function emitComponents(core, version, platform, directory, emit) {
  await mkdir(directory, { recursive: true });
  const listed = core.native.list({ platform }).slice().sort((left, right) => left.name.localeCompare(right.name));
  const kept = new Set();
  for (const item of listed) {
    const ir = core.native.resolve({ name: item.name });
    const emitted = emit(ir, { version });
    const name = path.basename(emitted.path);
    await writeFile(path.join(directory, name), emitted.content);
    kept.add(name);
  }
  const prefix = 'Werewolf';
  await removeStale(directory, kept, (name) => name.startsWith(prefix) && name.endsWith(platform === 'ios' ? '.swift' : '.kt'), platform === 'android');
  return [...kept];
}

async function removeStale(directory, kept, match, filesOnly = false) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (filesOnly && !entry.isFile()) continue;
    if (!entry.isFile()) continue;
    if (match(entry.name) && !kept.has(entry.name)) await rm(path.join(directory, entry.name));
  }
}

async function detectIos() {
  if (process.env.WW_NATIVE_SKIP === '1') return { available: false };
  const sdk = await run('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path']);
  const swiftc = await run('xcrun', ['--sdk', 'iphonesimulator', '--find', 'swiftc']);
  if (sdk.code !== 0 || swiftc.code !== 0) return { available: false };
  const sdkPath = sdk.stdout.trim();
  if (!sdkPath) return { available: false };
  return { available: true, sdk: sdkPath };
}

async function detectAndroid() {
  if (process.env.WW_NATIVE_SKIP === '1') return { available: false };
  const javaHome = await findJdk21();
  const sdk = await findAndroidSdk();
  const gradlew = path.join(androidRoot, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (!javaHome || !sdk || !await exists(gradlew)) return { available: false };
  return { available: true, javaHome, sdk, gradlew };
}

async function findJdk21() {
  const candidates = [];
  if (process.platform === 'darwin') {
    const home = await run('/usr/libexec/java_home', ['-v', '21']);
    if (home.code === 0 && home.stdout.trim()) candidates.push(home.stdout.trim());
  }
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME);
  candidates.push(
    '/Library/Java/JavaVirtualMachines/jdk-21.jdk/Contents/Home',
    '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home',
    '/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home',
    '/usr/lib/jvm/java-21-openjdk-amd64',
    '/usr/lib/jvm/java-21-openjdk-arm64',
    '/usr/lib/jvm/temurin-21-jdk-amd64',
    '/usr/lib/jvm/temurin-21-jdk-arm64',
  );
  for (const home of candidates) {
    if (await isJdk21(home)) return home;
  }
  return null;
}

async function isJdk21(home) {
  const result = await run(path.join(home, 'bin', process.platform === 'win32' ? 'java.exe' : 'java'), ['-version']);
  return result.code === 0 && /version "21(\.|")/.test(result.stderr);
}

async function findAndroidSdk() {
  const candidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(process.env.HOME ?? '', 'Library/Android/sdk'),
    path.join(process.env.HOME ?? '', 'Android/Sdk'),
    '/opt/homebrew/share/android-commandlinetools',
    '/usr/local/share/android-commandlinetools',
    '/usr/lib/android-sdk',
    '/opt/android-sdk',
  ].filter((value) => typeof value === 'string' && value.length > 0);
  for (const sdk of candidates) {
    try {
      const platforms = await readdir(path.join(sdk, 'platforms'));
      if (platforms.some((name) => name.startsWith('android-'))) return sdk;
    } catch {
      continue;
    }
  }
  return null;
}

async function typecheckIos(sdk) {
  const sources = await swiftSources(path.join(iosRoot, 'Sources'));
  const arch = process.arch === 'arm64' ? 'arm64' : 'x86_64';
  const result = await run('xcrun', [
    '--sdk', 'iphonesimulator', 'swiftc', '-typecheck',
    '-sdk', sdk,
    '-target', `${arch}-apple-ios16.0-simulator`,
    ...sources,
  ]);
  if (result.code !== 0) throw new Error(`swiftc -typecheck failed.\n${result.stdout}\n${result.stderr}`);
}

// The two pure chart files and the vectors test need no simulator: they build for the host and run from the repository root.
async function runChartVectorsIos() {
  const runtime = path.join(iosRoot, 'Sources/Generated/Runtime');
  const output = path.join(os.tmpdir(), `werewolf-chart-vectors-${process.pid}`);
  const build = await run('xcrun', [
    'swiftc', '-O', '-o', output,
    path.join(runtime, 'WerewolfStrings.swift'),
    path.join(runtime, 'WerewolfChartModel.swift'),
    path.join(runtime, 'WerewolfChartGeometry.swift'),
    path.join(iosRoot, 'Tests/ChartVectors/main.swift'),
  ]);
  if (build.code !== 0) throw new Error(`chart vectors build failed.\n${build.stdout}\n${build.stderr}`);
  const result = await run(output, [], { cwd: repoRoot });
  await rm(output, { force: true });
  if (result.code !== 0) throw new Error(`chart vectors failed.\n${result.stdout}\n${result.stderr}`);
}

// The range math has no UI dependency either, so its vectors build and run the same way.
async function runRangeVectorsIos() {
  const runtime = path.join(iosRoot, 'Sources/Generated/Runtime');
  const output = path.join(os.tmpdir(), `werewolf-range-vectors-${process.pid}`);
  const build = await run('xcrun', [
    'swiftc', '-O', '-o', output,
    path.join(runtime, 'WerewolfRangeMath.swift'),
    path.join(iosRoot, 'Tests/RangeVectors/main.swift'),
  ]);
  if (build.code !== 0) throw new Error(`range vectors build failed.\n${build.stdout}\n${build.stderr}`);
  const runs = [[], ['-AppleLocale', 'vi_VN', '-AppleLanguages', '(vi)']];
  try {
    for (const args of runs) {
      const result = await run(output, args, { cwd: repoRoot });
      if (result.code !== 0) throw new Error(`range vectors failed (${args.join(' ') || 'default locale'}).\n${result.stdout}\n${result.stderr}`);
    }
  } finally {
    await rm(output, { force: true });
  }
}

async function runCalendarVectorsIos() {
  const runtime = path.join(iosRoot, 'Sources/Generated/Runtime');
  const output = path.join(os.tmpdir(), `werewolf-calendar-vectors-${process.pid}`);
  const build = await run('xcrun', [
    'swiftc', '-O', '-o', output,
    path.join(runtime, 'WerewolfStrings.swift'),
    path.join(runtime, 'WerewolfCalendarMath.swift'),
    path.join(iosRoot, 'Tests/CalendarVectors/main.swift'),
  ]);
  if (build.code !== 0) throw new Error(`calendar vectors build failed.\n${build.stdout}\n${build.stderr}`);
  const runs = [[], ['-AppleLocale', 'vi_VN', '-AppleLanguages', '(vi)']];
  try {
    for (const args of runs) {
      const result = await run(output, args, { cwd: repoRoot });
      if (result.code !== 0) throw new Error(`calendar vectors failed (${args.join(' ') || 'default locale'}).\n${result.stdout}\n${result.stderr}`);
    }
  } finally {
    await rm(output, { force: true });
  }
}

async function swiftSources(directory) {
  const found = [];
  const entries = (await readdir(directory, { withFileTypes: true })).sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await swiftSources(full));
    else if (entry.name.endsWith('.swift')) found.push(full);
  }
  return found;
}

async function compileAndroid({ javaHome, sdk, gradlew }) {
  const properties = `sdk.dir=${sdk.replaceAll('\\', '\\\\')}\n`;
  await writeFile(path.join(androidRoot, 'local.properties'), properties);
  const result = await run(gradlew, ['compileDebugKotlin', '--no-daemon'], {
    cwd: androidRoot,
    env: { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk },
  });
  if (result.code !== 0) throw new Error(`compileDebugKotlin failed.\n${result.stdout}\n${result.stderr}`);
}

async function testAndroid({ javaHome, sdk, gradlew }) {
  const result = await run(gradlew, ['testDebugUnitTest', '--no-daemon'], {
    cwd: androidRoot,
    env: { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk },
  });
  if (result.code !== 0) throw new Error(`testDebugUnitTest failed.\n${result.stdout}\n${result.stderr}`);
}

function exists(file) {
  return access(file).then(() => true, () => false);
}

function run(command, args, options = {}) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let child;
    try {
      child = spawn(command, args, { cwd: options.cwd, env: options.env ?? process.env });
    } catch (error) {
      resolve({ code: 1, stdout: '', stderr: error.message });
      return;
    }
    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => resolve({ code: 1, stdout, stderr: `${stderr}${error.message}` }));
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invoked) {
  runNativeGate().then((result) => {
    process.exitCode = result.exitCode;
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
