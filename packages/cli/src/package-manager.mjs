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

export async function resolveManagerCommand(manager, { platform = process.platform, env = process.env, execPath = process.execPath } = {}) {
  if (!MANAGERS.includes(manager)) throw new WerewolfError('WW_DEPENDENCY', `Unsupported package manager: ${manager}.`, { exitCode: 2 });
  if (platform !== 'win32') return { executable: manager, prefix: [] };
  const searchPath = Object.entries(env).find(([name]) => name.toLowerCase() === 'path')?.[1] ?? '';
  for (const directory of searchPath.split(';').filter(Boolean)) {
    for (const suffix of ['.exe', '.cmd']) {
      const executable = path.join(directory, manager + suffix);
      try { await fs.access(executable); } catch (error) { if (error.code === 'ENOENT') continue; throw error; }
      if (suffix === '.exe') return { executable, prefix: [] };
      // Windows cannot launch a command shim without a shell. Invoke its known script directly instead.
      for (const relativePath of WINDOWS_SCRIPTS[manager] ?? []) {
        const script = path.join(directory, ...relativePath.split('/'));
        try { await fs.access(script); return { executable: execPath, prefix: [script] }; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
      }
    }
  }
  throw new WerewolfError('WW_INSTALL', `Cannot resolve ${manager}.cmd to a supported script or locate ${manager}.exe on PATH. Install a standard package-manager launcher and retry.`, { exitCode: 1 });
}

function runInstall(spawn, command, args, root, manager) {
  return new Promise((resolve, reject) => {
    const fail = (message, cause, details) => reject(new WerewolfError('WW_INSTALL', `${manager} installation failed: ${message}`, { cause, details }));
    let child;
    let stderr = Buffer.alloc(0);
    try { child = spawn(command.executable, [...command.prefix, ...args], { cwd: root, shell: false, stdio: ['ignore', 'pipe', 'pipe'] }); }
    catch (cause) { fail(cause.message, cause); return; }
    // Drain process output without forwarding anything to JSON stdout or retaining unbounded logs.
    child.stdout?.resume();
    child.stderr?.on('data', chunk => { stderr = Buffer.concat([stderr, chunk]).subarray(-8192); });
    child.once('error', cause => fail(cause.message, cause));
    child.once('close', (code, signal) => code === 0 && !signal ? resolve() : fail(signal ? `terminated by ${signal}.` : `exit code ${code}.`, undefined, { code, signal, stderr: stderr.toString('utf8') }));
  });
}

export async function installDependencies({ project, specs, spawn = spawnProcess, platform, env }) {
  const installed = normalizeDependencySpecs(specs);
  if (!MANAGERS.includes(project.packageManager)) throw new WerewolfError('WW_DEPENDENCY', 'Select a supported package manager before installing.', { exitCode: 2 });
  if (!installed.length) return { installed };
  const command = await resolveManagerCommand(project.packageManager, { platform, env });
  const pinned = installed.filter(spec => semver.valid(spec.slice(spec.lastIndexOf('@') + 1)));
  const ranged = installed.filter(spec => !pinned.includes(spec));
  // The CLI discards installer output, so npm's audit report and funding message are never shown. Skipping them
  // also avoids a silent stall when the advisory endpoint does not answer. Users still get both from npm directly.
  const operation = project.packageManager === 'npm' ? ['install', '--no-audit', '--no-fund'] : ['add'];
  if (ranged.length) await runInstall(spawn, command, [...operation, ...ranged], project.root, project.packageManager);
  if (pinned.length) await runInstall(spawn, command, [...operation, '-E', ...pinned], project.root, project.packageManager);
  return { installed };
}
