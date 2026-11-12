import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveManagerCommand } from '../src/package-manager.mjs';
import { nativeNames } from '../../../scripts/native-components.mjs';
import { runProcess } from './process.mjs';

const nativeFixtures = fileURLToPath(new URL('native/', import.meta.url));
export const NATIVE_COMPONENTS = nativeNames();

export async function copyNativeFixture({ platform, destination }) {
  await fs.cp(path.join(nativeFixtures, platform), destination, { recursive: true });
  if (platform === 'ios') {
    await fs.rm(path.join(destination, 'Sources/Generated'), { recursive: true, force: true });
    return;
  }
  const kotlin = path.join(destination, 'src/main/kotlin/dev/werewolfui');
  await fs.rm(path.join(kotlin, 'tokens'), { recursive: true, force: true });
  await fs.rm(path.join(kotlin, 'runtime'), { recursive: true, force: true });
  for (const name of await fs.readdir(kotlin)) {
    if (name.startsWith('Werewolf') && name.endsWith('.kt')) await fs.rm(path.join(kotlin, name));
  }
  const gradle = path.join(destination, 'build.gradle.kts');
  const source = await fs.readFile(gradle, 'utf8');
  const application = source
    .replace('id("com.android.library")', 'id("com.android.application")')
    .replace('minSdk = 24', 'applicationId = "dev.werewolfui"\n        minSdk = 24');
  await fs.writeFile(gradle, application);
}

export async function exerciseNativeLayout({ root, platform, cli }) {
  const init = await cli(['init', '--platform', platform]);
  if (init.exitCode !== 0) throw new Error(`init --platform ${platform} failed: ${JSON.stringify(init.result ?? init)}`);
  const add = await cli(['add', ...NATIVE_COMPONENTS, '--platform', platform]);
  if (add.exitCode !== 0) throw new Error(`add --platform ${platform} failed: ${JSON.stringify(add.result ?? add)}`);
  return { init, add };
}

export async function installPackedCli({ root, spec, run = runProcess }) {
  await fs.writeFile(path.join(root, 'package.json'), `${JSON.stringify({ private: true, name: 'werewolf-native-layout' }, null, 2)}\n`);
  const npm = await resolveManagerCommand('npm');
  const installed = await run(npm.executable, [...npm.prefix, 'install', spec, '--engine-strict', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: root });
  if (installed.code !== 0) throw new Error(`Packed CLI install failed.\n${installed.stdout}\n${installed.stderr}`);
  return path.join(root, 'node_modules/werewolf-ui/dist/cli.mjs');
}
