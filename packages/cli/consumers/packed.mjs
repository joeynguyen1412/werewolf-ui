import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { resolveManagerCommand } from '../src/package-manager.mjs';
import { runProcess } from './process.mjs';

export const repository = fileURLToPath(new URL('../../../', import.meta.url));
const fixtures = fileURLToPath(new URL('fixtures/', import.meta.url));

export async function packRelease(t, report) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'werewolf release ')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const npm = await resolveManagerCommand('npm');
  const result = await runProcess(npm.executable,
    [...npm.prefix, 'pack', '-w', 'werewolf-ui', '--ignore-scripts', '--json', '--pack-destination', root], { cwd: repository });
  assert.equal(result.code, 0, result.stderr);
  const [metadata] = JSON.parse(result.stdout);
  const tarball = path.join(root, metadata.filename);
  const fileHashes = Object.fromEntries(await Promise.all(metadata.files.map(async file => [file.path,
    createHash('sha256').update(await fs.readFile(path.join(repository, 'packages/cli', file.path))).digest('hex')])));
  report.package = { name: metadata.name, version: metadata.version, integrity: metadata.integrity,
    sha256: createHash('sha256').update(await fs.readFile(tarball)).digest('hex'), files: metadata.files.map(file => file.path) };
  return { root, tarball, metadata, fileHashes };
}

export async function packedConsumer({ packed, framework, manager, report }) {
  const root = path.join(packed.root, `${framework} ${manager} app`);
  await fs.cp(path.join(fixtures, framework), root, { recursive: true });
  await fs.cp(path.join(fixtures, 'shared/tsconfig.json'), path.join(root, 'tsconfig.json'));
  await fs.cp(path.join(fixtures, 'shared/postcss.config.mjs'), path.join(root, 'postcss.config.mjs'));
  await fs.cp(path.join(fixtures, 'shared/Screen.tsx'), path.join(root, framework === 'next' ? 'src/app/page.tsx' : 'src/App.tsx'));
  if (manager === 'yarn') await fs.writeFile(path.join(root, '.yarnrc.yml'), 'nodeLinker: node-modules\nenableGlobalCache: true\n');
  if (manager === 'pnpm') await fs.writeFile(path.join(root, 'pnpm-workspace.yaml'), 'allowBuilds:\n  esbuild@0.25.12: true\n');
  const launcher = await resolveManagerCommand(manager);
  const command = async (executable, args, options = {}) => {
    try {
      const result = await runProcess(executable, args, { cwd: root, ...options });
      report.commands.push({ executable, args, ...result });
      return result;
    } catch (error) {
      report.commands.push({ executable, args, ...error.processResult, error: error.message, cleanupError: error.cleanupError });
      throw error;
    }
  };
  report.managerVersion = (await command(launcher.executable, [...launcher.prefix, '--version'])).stdout.trim();
  const spec = `werewolf-ui@file:${packed.tarball.replaceAll('\\', '/')}`;
  const installArgs = manager === 'npm' ? ['install', spec, '--engine-strict', '--no-audit', '--no-fund'] : ['add', '-E', spec];
  const installed = await command(launcher.executable, [...launcher.prefix, ...installArgs]);
  assert.equal(installed.code, 0, installed.stderr + installed.stdout);
  const binary = path.join(root, 'node_modules/werewolf-ui/dist/cli.mjs');
  // `add` runs the package manager inside the CLI. Skip npm's audit and funding requests so the gate
  // does not wait on the advisory endpoint, which can hang without a response.
  const cliEnv = { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' };
  const cli = async args => {
    const result = await command(process.execPath, [binary, ...args, '--yes', '--json'], { env: cliEnv });
    assert.equal(result.stderr, '', JSON.stringify(result));
    return { exitCode: result.code, result: JSON.parse(result.stdout) };
  };
  return { root, binary, cli,
    read: file => fs.readFile(path.join(root, file), 'utf8'),
    write: (file, content) => fs.writeFile(path.join(root, file), content),
    build: () => command(launcher.executable, [...launcher.prefix, 'run', 'build']),
  };
}

export async function recordConsumer(app, report, evidence) {
  const manifest = JSON.parse(await app.read('package.json'));
  const names = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).sort();
  report.dependencies = Object.fromEntries(await Promise.all(names.map(async name => [name,
    JSON.parse(await app.read(`node_modules/${name}/package.json`)).version])));
  const locks = { npm: 'package-lock.json', pnpm: 'pnpm-lock.yaml', yarn: 'yarn.lock', bun: 'bun.lock' };
  await fs.copyFile(path.join(app.root, locks[report.manager]), path.join(evidence, `${report.framework}-${report.manager}-${locks[report.manager]}`));
}
