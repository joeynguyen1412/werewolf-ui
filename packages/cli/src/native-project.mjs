import fs from 'node:fs/promises';
import path from 'node:path';
import { NATIVE_PROJECT, WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';
import { projectError } from './project-config.mjs';

const BUILD_FILES = ['build.gradle', 'build.gradle.kts'];
const SETTINGS_FILES = ['settings.gradle', 'settings.gradle.kts'];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function includedModules(source) {
  const code = stripComments(source).replace(/\bincludeBuild\b/g, '');
  const names = new Set();
  for (const match of code.matchAll(/\binclude\s*\(([^)]*)\)|\binclude\s+([^\n]+)/g)) {
    const body = match[1] ?? match[2] ?? '';
    for (const quoted of body.matchAll(/['"]([^'"]+)['"]/g)) {
      const name = quoted[1].replace(/^:/, '');
      if (name) names.add(name);
    }
  }
  return [...names];
}

function appliedPlugins(source) {
  const plugins = new Set();
  for (const statement of stripComments(source).split(/[;\n]/)) {
    if (/\bapply\s*\(\s*false\s*\)/.test(statement) || /\bapply\s+false\b/.test(statement) || /\bapply\s*=\s*false\b/.test(statement)) continue;
    if (statement.includes('android.application')) plugins.add('application');
    else if (statement.includes('android.library')) plugins.add('library');
  }
  return plugins;
}

function nativeMissing(cwd, cause) {
  return projectError(NATIVE_PROJECT, `No SwiftPM package, Xcode project or Gradle app module at ${cwd}. Select the app directory with --cwd. Parent directories and nested projects are not searched. Symlinked markers are ignored. An includeBuild composite build is not an app module.`, cause);
}

async function selectedRoot(cwd) {
  if (typeof cwd !== 'string' || !cwd) throw projectError('WW_PROJECT_ROOT', 'Choose a project directory with --cwd.');
  try {
    const root = await fs.realpath(path.resolve(cwd));
    if (!(await fs.stat(root)).isDirectory()) throw new Error('Project directory is not a directory.');
    return root;
  } catch (cause) {
    if (cause instanceof WerewolfError) throw cause;
    throw nativeMissing(cwd, cause);
  }
}

async function markerText(root, name) {
  try { return await fs.readFile(path.join(root, name), 'utf8'); }
  catch (cause) { throw projectError('WW_PROJECT_CONFIG', `Cannot read ${name}: ${cause.message}`, cause); }
}

function directEntries(listed) {
  return {
    files: new Set(listed.filter(entry => entry.isFile()).map(entry => entry.name)),
    xcode: listed.filter(entry => entry.isDirectory() && entry.name.endsWith('.xcodeproj') && entry.name.length > '.xcodeproj'.length)
      .map(entry => entry.name).sort(),
  };
}

function xcodeChoice(xcode, project) {
  if (project !== undefined) {
    const selected = validateRelativePath(project);
    if (!xcode.includes(selected)) {
      const found = xcode.length ? xcode.join(', ') : 'none';
      throw projectError('WW_PROJECT_AMBIGUOUS', `No Xcode project at ${selected}. Found: ${found}. Pass --project <path> to select one.`);
    }
    return selected;
  }
  if (xcode.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', `Multiple Xcode projects found: ${xcode.join(', ')}. Pass --project <path> to select one.`);
  return xcode[0];
}

async function gradleModule(root) {
  let listed;
  try { listed = await fs.readdir(root, { withFileTypes: true }); }
  catch (cause) { throw nativeMissing(root, cause); }
  const { files } = directEntries(listed);
  const modules = [];
  for (const name of SETTINGS_FILES) {
    if (files.has(name)) modules.push(...includedModules(await markerText(root, name)));
  }
  if (modules.length) {
    const listedModules = [...new Set(modules)].join(', ');
    throw projectError('WW_PROJECT_AMBIGUOUS', `A Gradle multi-module root is not a selected app. Modules: ${listedModules}. Pass --module <name>, or select the app directory with --cwd.`);
  }
  const builds = BUILD_FILES.filter(name => files.has(name));
  if (builds.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', 'Multiple Gradle build files found. Keep one build script in the app module.');
  if (!builds.length) throw nativeMissing(root);
  const plugins = appliedPlugins(await markerText(root, builds[0]));
  if (plugins.has('application')) return { root, platform: 'android', kind: 'gradle', marker: builds[0] };
  if (plugins.has('library')) {
    throw projectError(NATIVE_PROJECT, `The Gradle module at ${root} applies the Android library plugin, not the application plugin. Pass --module <name> to select the app module.`);
  }
  throw nativeMissing(root);
}

export async function detectNativeProject({ cwd = process.cwd(), platform, project, module } = {}) {
  if (platform !== 'ios' && platform !== 'android') throw new WerewolfError('WW_PLATFORM', 'Choose --platform ios or android.', { exitCode: 2 });
  const root = await selectedRoot(cwd);
  if (platform === 'android' && module !== undefined) {
    const relative = validateRelativePath(module);
    const moduleRoot = await resolveProjectPath({ root, relativePath: relative, mustExist: true });
    if (!(await fs.stat(moduleRoot)).isDirectory()) throw nativeMissing(cwd);
    return gradleModule(moduleRoot);
  }

  let listed;
  try { listed = await fs.readdir(root, { withFileTypes: true }); }
  catch (cause) { throw nativeMissing(cwd, cause); }
  const { files, xcode } = directEntries(listed);

  if (platform === 'ios') {
    if (project !== undefined || xcode.length > 0) {
      const marker = xcodeChoice(xcode, project);
      if (marker) return { root, platform, kind: 'xcode', marker };
    }
    if (files.has('Package.swift')) return { root, platform, kind: 'swiftpm', marker: 'Package.swift' };
    throw nativeMissing(cwd);
  }

  return gradleModule(root);
}
