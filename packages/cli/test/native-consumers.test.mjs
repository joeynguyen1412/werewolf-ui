import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyNativeFixture, exerciseNativeLayout } from '../consumers/native-layout.mjs';
import { runCli } from '../src/run.mjs';
import { createCore } from '../../core/src/index.mjs';

const repoRoot = fileURLToPath(new URL('../../..', import.meta.url));
const core = await createCore({ dataUrl: new URL('../../core/data/manifest.json', import.meta.url) });

async function tempRoot(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf native consumer ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

function cliFor(root) {
  return (args) => runCli([...args, '--cwd', root, '--yes', '--json'], { cwd: root, core, isTTY: false, env: {} });
}

test('init and add land in a copy of each native fixture and the gate does not rewrite them', async (t) => {
  const root = await tempRoot(t);
  const ios = path.join(root, 'ios');
  const android = path.join(root, 'android');
  await copyNativeFixture({ platform: 'ios', destination: ios });
  await copyNativeFixture({ platform: 'android', destination: android });
  assert.match(await fs.readFile(path.join(android, 'build.gradle.kts'), 'utf8'), /com\.android\.application/);
  assert.match(await fs.readFile(path.join(android, 'build.gradle.kts'), 'utf8'), /applicationId = "dev\.werewolfui"/);
  await assert.rejects(fs.lstat(path.join(ios, 'Sources/Generated')), { code: 'ENOENT' });

  await exerciseNativeLayout({ root: ios, platform: 'ios', cli: cliFor(ios) });
  await exerciseNativeLayout({ root: android, platform: 'android', cli: cliFor(android) });

  const button = await fs.readFile(path.join(ios, 'Sources/Generated/WerewolfButton.swift'), 'utf8');
  assert.match(button, /public struct WerewolfButton\b/);
  await fs.readFile(path.join(ios, 'Sources/Generated/Tokens/WerewolfTokens.swift'), 'utf8');
  await fs.readFile(path.join(ios, 'Sources/Generated/Runtime/WerewolfTheme.swift'), 'utf8');
  await fs.readFile(path.join(ios, 'Sources/Gallery.swift'), 'utf8');
  await assert.rejects(fs.lstat(path.join(ios, 'Sources/Generated/Components/WerewolfButton.swift')), { code: 'ENOENT' });
  const iosLedger = JSON.parse(await fs.readFile(path.join(ios, '.werewolf/managed.json'), 'utf8'));
  assert.equal(iosLedger.files['Sources/Generated/WerewolfButton.swift'].platform, 'ios');
  assert.equal(typeof iosLedger.files['Sources/Generated/Tokens/WerewolfTokens.swift'], 'string');

  const kotlin = await fs.readFile(path.join(android, 'src/main/kotlin/dev/werewolfui/WerewolfButton.kt'), 'utf8');
  assert.match(kotlin, /^package dev\.werewolfui$/m);
  await fs.readFile(path.join(android, 'src/main/kotlin/dev/werewolfui/tokens/WerewolfTokens.kt'), 'utf8');
  await fs.readFile(path.join(android, 'src/main/kotlin/dev/werewolfui/runtime/WerewolfTheme.kt'), 'utf8');
  await fs.readFile(path.join(android, 'src/main/kotlin/dev/werewolfui/gallery/Gallery.kt'), 'utf8');
  const androidLedger = JSON.parse(await fs.readFile(path.join(android, '.werewolf/managed.json'), 'utf8'));
  assert.equal(androidLedger.files['src/main/kotlin/dev/werewolfui/WerewolfButton.kt'].platform, 'android');

  const gate = spawnSync(process.execPath, ['scripts/native-gate.mjs'], {
    cwd: repoRoot,
    env: {
      ...process.env,
      WW_NATIVE_SKIP: '1',
      WW_NATIVE_REGENERATE: '0',
      WW_NATIVE_IOS: ios,
      WW_NATIVE_ANDROID: android,
    },
    encoding: 'utf8',
  });
  assert.equal(gate.status, 0, `${gate.stdout}\n${gate.stderr}`);
  assert.match(gate.stdout, /skip: iOS toolchain not found/);
  assert.match(gate.stdout, /skip: Android toolchain not found/);
  assert.equal(await fs.readFile(path.join(ios, 'Sources/Generated/WerewolfButton.swift'), 'utf8'), button);
});

test('the consumer suite installs the packed tarball and the release checklist names the manual checks', async () => {
  const suite = await fs.readFile(path.join(repoRoot, 'packages/cli/consumers/suite.mjs'), 'utf8');
  assert.match(suite, /copyNativeFixture/);
  assert.match(suite, /exerciseNativeLayout/);
  assert.match(suite, /native-gate\.mjs/);
  assert.match(suite, /WW_NATIVE_REGENERATE/);
  assert.match(suite, /werewolf-ui@file:/);
  const release = await fs.readFile(path.join(repoRoot, 'docs/release.md'), 'utf8');
  assert.match(release, /VoiceOver/);
  assert.match(release, /TalkBack/);
  assert.match(release, /largest text size/i);
  assert.match(release, /both modes/);
  assert.match(release, /before the release that ships native/);
  assert.doesNotMatch(release, /\u2014/);
});
