import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn as spawnProcess } from 'node:child_process';
import semver from 'semver';
import { WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath } from '../../core/src/path-policy.mjs';
import { projectError } from './project-config.mjs';

const LOCKFILES = { 'package-lock.json': 'npm', 'npm-shrinkwrap.json': 'npm', 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'bun.lock': 'bun', 'bun.lockb': 'bun' };
const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'];

export async function detectPackageManager({ root, explicit, declared }) {
  if (explicit !== undefined) {
    if (!MANAGERS.includes(explicit)) throw projectError('WW_PROJECT_CONFIG', 'Choose npm, pnpm, yarn or bun as packageManager.');
    return explicit;
  }
  const found = new Set();
  for (const [file, manager] of Object.entries(LOCKFILES)) {
    const resolved = await resolveProjectPath({ root, relativePath: file, mustExist: false });
    try { await fs.access(resolved); found.add(manager); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (found.size > 1) throw projectError('WW_PROJECT_AMBIGUOUS', 'Multiple package-manager lockfiles found. Select --package-manager explicitly in the selected --cwd.');
  const declaredManager = typeof declared === 'string' ? declared.split('@')[0] : undefined;
  if (declared !== undefined && !MANAGERS.includes(declaredManager)) throw projectError('WW_PROJECT_CONFIG', 'Unsupported package.json packageManager. Select a supported package manager explicitly.');
  if (found.size === 1) {
    const [manager] = found;
    if (declaredManager && declaredManager !== manager) throw projectError('WW_PROJECT_AMBIGUOUS', 'The lockfile and package.json packageManager disagree. Select --package-manager explicitly.');
    return manager;
  }
  if (declaredManager) return declaredManager;
  throw projectError('WW_PROJECT_CONFIG', 'No package-manager lockfile found. Select --package-manager explicitly or create one supported lockfile.');
}

export function normalizeDependencySpecs(specs) {
  if (!Array.isArray(specs)) throw new WerewolfError('WW_DEPENDENCY', 'Dependency specs must be an array.', { exitCode: 2 });
  const versions = new Map();
  for (const spec of specs) {
    const match = typeof spec === 'string' && /^((?:@[a-z0-9._-]+\/)?[a-z0-9][a-z0-9._-]*)(?:@([a-zA-Z0-9.^~*+|<>= -]+))?$/.exec(spec);
    if (!match || match[2] !== undefined && !match[2].trim()) throw new WerewolfError('WW_DEPENDENCY', `Invalid dependency spec: ${JSON.stringify(spec)}. Use a package name with an optional version.`, { exitCode: 2 });
    const [, name, version = ''] = match;
    if (versions.has(name) && versions.get(name) !== version) throw new WerewolfError('WW_DEPENDENCY_CONFLICT', `Conflicting requested versions for ${name}. Choose one version before installing.`, { exitCode: 2 });
    versions.set(name, version);
  }
  return [...versions].map(([name, version]) => version ? `${name}@${version}` : name).sort();
}

const WINDOWS_SCRIPTS = {
  npm: ['node_modules/npm/bin/npm-cli.js'],
  pnpm: ['node_modules/pnpm/bin/pnpm.cjs', 'node_modules/corepack/dist/pnpm.js'],
  yarn: ['node_modules/yarn/bin/yarn.js', 'node_modules/corepack/dist/yarn.js'],
};

function pathDirectories(env) {
  const searchPath = Object.entries(env).find(([name]) => name.toLowerCase() === 'path')?.[1] ?? '';
  return searchPath.split(path.delimiter).filter(directory => directory && path.isAbsolute(directory) && !directory.split(/[\\/]/).includes('node_modules'));
}

export async function resolveManagerCommand(manager, { platform = process.platform, env = process.env, execPath = process.execPath, access = fs.access } = {}) {
  if (!MANAGERS.includes(manager)) throw new WerewolfError('WW_DEPENDENCY', `Unsupported package manager: ${manager}.`, { exitCode: 2 });
  const directories = pathDirectories(env);
  if (platform !== 'win32') {
    for (const directory of directories) {
      const executable = path.join(directory, manager);
      try {
        await access(executable, fs.constants.X_OK);
        return { executable, prefix: [] };
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'EACCES') continue;
        throw error;
      }
    }
    throw new WerewolfError('WW_INSTALL', `Cannot resolve ${manager} on PATH outside node_modules. Install it and retry.`, { exitCode: 1 });
  }
  for (const directory of directories) {
    for (const suffix of ['.exe', '.cmd']) {
      const executable = path.join(directory, manager + suffix);
      try { await access(executable); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
      if (suffix === '.exe') return { executable, prefix: [] };
      // Windows cannot launch a command shim without a shell. Invoke its known script directly instead.
      for (const relativePath of WINDOWS_SCRIPTS[manager] ?? []) {
        const script = path.join(directory, ...relativePath.split('/'));
        try { await access(script); return { executable: execPath, prefix: [script] }; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
      }
    }
  }
  throw new WerewolfError('WW_INSTALL', `Cannot resolve ${manager}.cmd to a supported script or locate ${manager}.exe on PATH. Install a standard package-manager launcher and retry.`, { exitCode: 1 });
}

function runInstall(spawn, command, args, root, manager, env) {
  return new Promise((resolve, reject) => {
    const fail = (message, cause, details) => reject(new WerewolfError('WW_INSTALL', `${manager} installation failed: ${message}`, { cause, details }));
    let child;
    let stderr = Buffer.alloc(0);
    const options = { cwd: root, shell: false, stdio: ['ignore', 'pipe', 'pipe'], ...(env ? { env } : {}) };
    try { child = spawn(command.executable, [...command.prefix, ...args], options); }
    catch (cause) { fail(cause.message, cause); return; }
    // Drain process output without forwarding anything to JSON stdout or retaining unbounded logs.
    child.stdout?.resume();
    child.stderr?.on('data', chunk => { stderr = Buffer.concat([stderr, chunk]).subarray(-8192); });
    child.once('error', cause => fail(cause.message, cause));
    child.once('close', (code, signal) => code === 0 && !signal ? resolve() : fail(signal ? `terminated by ${signal}.` : `exit code ${code}.`, undefined, { code, signal, stderr: stderr.toString('utf8') }));
  });
}

function commandOutput(spawn, command, args, root) {
  return new Promise(resolve => {
    let child;
    let out = '';
    try { child = spawn(command.executable, [...command.prefix, ...args], { cwd: root, shell: false, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch { resolve(''); return; }
    child.stdout?.on('data', chunk => { out = (out + chunk.toString('utf8')).slice(-200); });
    child.stderr?.resume?.();
    child.once('error', () => resolve(''));
    child.once('close', code => resolve(code === 0 ? out.trim() : ''));
  });
}

// npm, pnpm and bun share --ignore-scripts. Yarn 1 does too. Yarn 2+ dropped that flag; skip-build (Yarn 4) and YARN_ENABLE_SCRIPTS stop lifecycle scripts there.
async function scriptPolicy(manager, spawn, command, root, env) {
  if (manager !== 'yarn') return { args: ['--ignore-scripts'], env: undefined };
  const major = Number.parseInt(await commandOutput(spawn, command, ['--version'], root), 10);
  if (major >= 2) return { args: major >= 4 ? ['--mode=skip-build'] : [], env: { ...(env ?? process.env), YARN_ENABLE_SCRIPTS: 'false' } };
  return { args: ['--ignore-scripts'], env: undefined };
}

export async function installDependencies({ project, specs, spawn = spawnProcess, platform, env }) {
  const installed = normalizeDependencySpecs(specs);
  if (!MANAGERS.includes(project.packageManager)) throw new WerewolfError('WW_DEPENDENCY', 'Select a supported package manager before installing.', { exitCode: 2 });
  if (!installed.length) return { installed };
  const command = await resolveManagerCommand(project.packageManager, { platform, env });
  const pinned = installed.filter(spec => semver.valid(spec.slice(spec.lastIndexOf('@') + 1)));
  const ranged = installed.filter(spec => !pinned.includes(spec));
  const operation = project.packageManager === 'npm' ? 'install' : 'add';
  const { args: scripts, env: spawnEnv } = await scriptPolicy(project.packageManager, spawn, command, project.root, env);
  // The bulk advisory request can sit until npm's own timeout and block add.
  const quiet = project.packageManager === 'npm' ? ['--no-audit', '--no-fund'] : [];
  if (ranged.length) await runInstall(spawn, command, [operation, ...scripts, ...quiet, ...ranged], project.root, project.packageManager, spawnEnv);
  if (pinned.length) await runInstall(spawn, command, [operation, ...scripts, '-E', ...quiet, ...pinned], project.root, project.packageManager, spawnEnv);
  return { installed };
}
