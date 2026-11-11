import fs from 'node:fs/promises';
import path from 'node:path';
import { NATIVE_PROJECT, WerewolfError } from '../../core/src/errors.mjs';
import { projectError } from './project-config.mjs';

const BUILD_FILES = ['build.gradle', 'build.gradle.kts'];
const SETTINGS_FILES = ['settings.gradle', 'settings.gradle.kts'];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
}

function includesSubprojects(source) {
  const code = stripComments(source).replace(/\bincludeBuild\b/g, '');
  return /\binclude\s*\(/.test(code) || /\binclude\s+['"]/.test(code);
}

function nativeMissing(cwd, cause) {
  return projectError(NATIVE_PROJECT, `No SwiftPM package, Xcode project or Gradle app module at ${cwd}. Select the app directory with --cwd; parent directories and nested projects are not searched.`, cause);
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

export async function detectNativeProject({ cwd = process.cwd(), platform } = {}) {
  if (platform !== 'ios' && platform !== 'android') throw new WerewolfError('WW_PLATFORM', 'Choose --platform ios or android.', { exitCode: 2 });
  const root = await selectedRoot(cwd);
  let listed;
  try { listed = await fs.readdir(root, { withFileTypes: true }); }
  catch (cause) { throw nativeMissing(cwd, cause); }
  const files = new Set(listed.filter(entry => entry.isFile()).map(entry => entry.name));
  const xcode = listed.filter(entry => entry.isDirectory() && entry.name.endsWith('.xcodeproj') && entry.name.length > '.xcodeproj'.length)
    .map(entry => entry.name).sort();

  if (platform === 'ios') {
    const swiftpm = files.has('Package.swift');
    if (swiftpm && xcode.length) throw projectError('WW_PROJECT_AMBIGUOUS', `Both a SwiftPM package and an Xcode project (${xcode.join(', ')}) are in this directory. Use --cwd to select one project.`);
    if (xcode.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', `Multiple Xcode projects found (${xcode.join(', ')}). Use --cwd to select one project directory.`);
    if (swiftpm) return { root, platform, kind: 'swiftpm', marker: 'Package.swift' };
    if (xcode.length === 1) return { root, platform, kind: 'xcode', marker: xcode[0] };
    throw nativeMissing(cwd);
  }

  for (const name of SETTINGS_FILES) {
    if (files.has(name) && includesSubprojects(await markerText(root, name))) {
      throw projectError('WW_PROJECT_AMBIGUOUS', 'A Gradle multi-module root is not a selected app. Use --cwd to select the app module.');
    }
  }
  const builds = BUILD_FILES.filter(name => files.has(name));
  if (builds.length > 1) throw projectError('WW_PROJECT_AMBIGUOUS', 'Multiple Gradle build files found. Keep one build script in the app module.');
  if (builds.length === 1) return { root, platform, kind: 'gradle', marker: builds[0] };
  throw nativeMissing(cwd);
}
