import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import path from 'node:path';
import ignore from 'ignore';
import { WerewolfError } from './errors.mjs';
import { resolveProjectPath, validateRelativePath } from './path-policy.mjs';

const EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.css', '.mjs']);
const EXCLUDED = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.nuxt', '.turbo', '.cache', '.output', '.vercel', '.werewolf']);
const IGNORE_FILES = ['.gitignore', '.ignore', '.werewolfignore'];
const MAX_BYTES = 1048576;
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function checkCancellation(signal) {
  if (signal?.aborted) throw new WerewolfError('WW_CANCELLED', 'Lint was cancelled. No clean result is available.', { exitCode: 130 });
}

function diagnostic(file, code, message, severity = 'error') {
  return { code, severity, file, offsets: { start: 0, end: 0 }, range: { start: { line: 1, column: 1 }, end: { line: 1, column: 1 } }, message, suggestions: [], fix: null };
}

function relativeSelection(value) {
  if (value === '.' || value === './') return '';
  return validateRelativePath(value.startsWith('./') ? value.slice(2) : value);
}

async function regularTarget(root, relativePath, io) {
  const target = await resolveProjectPath({ root, relativePath, mustExist: true });
  let current = root;
  for (const part of relativePath.split('/')) {
    current = path.join(current, part);
    if ((await io.lstat(current)).isSymbolicLink()) throw new WerewolfError('WW_PATH', `Lint does not follow symbolic links: ${relativePath}.`, { exitCode: 2 });
  }
  return target;
}

function sameFile(a, b) {
  return a.dev === b.dev && a.ino === b.ino && a.size === b.size && a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs;
}

async function boundedRead(state, relativePath, metadata) {
  checkCancellation(state.signal);
  if (metadata.size > MAX_BYTES) return null;
  const target = await regularTarget(state.root, relativePath, state.io);
  const handle = await state.io.open(target, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const before = await handle.stat();
    if (!before.isFile() || !sameFile(before, metadata)) throw new WerewolfError('WW_CONFLICT', `${relativePath} changed before reading.`);
    const buffer = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < buffer.length) {
      checkCancellation(state.signal);
      const { bytesRead } = await handle.read(buffer, length, Math.min(65536, buffer.length - length), null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    checkCancellation(state.signal);
    if (length > MAX_BYTES) return null;
    const after = await handle.stat();
    if (!sameFile(before, after) || !sameFile(after, await state.io.lstat(target)) || await state.io.realpath(target) !== target) {
      throw new WerewolfError('WW_CONFLICT', `${relativePath} changed while reading.`);
    }
    const bytes = Buffer.from(buffer.subarray(0, length));
    const content = bytes.toString('utf8');
    if (!Buffer.from(content).equals(bytes)) throw new WerewolfError('WW_ENCODING', `${relativePath} is not valid UTF-8. Convert it before linting.`);
    return { path: relativePath, content, bytes, physicalPath: target };
  } finally { await handle.close(); }
}

async function directoryRules(state, directory, frames) {
  const rules = ignore({ ignorecase: false });
  for (const name of IGNORE_FILES) {
    const relative = directory ? `${directory}/${name}` : name;
    let metadata;
    try { metadata = await state.io.lstat(path.join(state.root, relative)); }
    catch (cause) {
      if (cause.code !== 'ENOENT') throw cause;
      if (!state.guards.has(relative)) state.guards.set(relative, { path: relative, before: null, physicalPath: path.join(state.root, relative) });
      continue;
    }
    if (!metadata.isFile()) throw new WerewolfError('WW_PATH', `Ignore policy must be a regular file: ${relative}.`, { exitCode: 2 });
    const record = await boundedRead(state, relative, metadata);
    if (!record) throw new WerewolfError('WW_LIMIT', `Ignore policy ${relative} exceeds 1 MiB. Split it before linting.`);
    const earlier = state.guards.get(relative);
    if (earlier && (!earlier.bytes || !earlier.bytes.equals(record.bytes) || earlier.physicalPath !== record.physicalPath)) {
      throw new WerewolfError('WW_CONFLICT', `${relative} changed during ignore discovery.`);
    }
    state.guards.set(relative, record);
    rules.add(record.content.replace(/^\uFEFF/, ''));
  }
  return [...frames, { directory, rules }];
}

function ignored(relative, directory, frames) {
  let result = false;
  for (const frame of frames) {
    const local = frame.directory ? relative.slice(frame.directory.length + 1) : relative;
    const match = frame.rules.test(local + (directory ? '/' : ''));
    if (match.ignored) result = true;
    else if (match.unignored) result = false;
  }
  return result;
}

async function loadSource(state, relative, metadata) {
  if (++state.selected > 500) {
    state.coverage.limitFailures++;
    state.diagnostics.push(diagnostic(relative, 'WW_LIMIT', 'Lint accepts at most 500 source files. Select smaller paths.'));
    state.stopped = true;
    return;
  }
  let record;
  try { record = await boundedRead(state, relative, metadata); }
  catch (cause) {
    if (cause.code !== 'WW_ENCODING') throw cause;
    state.diagnostics.push(diagnostic(relative, cause.code, cause.message));
    return;
  }
  if (!record) {
    state.coverage.limitFailures++;
    state.diagnostics.push(diagnostic(relative, 'WW_LIMIT', `${relative} exceeds 1 MiB. It was not loaded for analysis.`));
  } else state.files.push(record);
}

async function visit(state, relative, frames) {
  checkCancellation(state.signal);
  if (state.stopped || state.visited.has(relative)) return;
  state.visited.add(relative);
  if (relative.split('/').some(part => EXCLUDED.has(part)) || state.exclude.has(relative)) return;
  if (++state.entries > 20000 || relative.split('/').length > 100) {
    state.coverage.limitFailures++;
    state.diagnostics.push(diagnostic(relative, 'WW_LIMIT', 'Traversal limit reached. Select smaller or shallower source paths.'));
    state.stopped = true;
    return;
  }
  const metadata = await state.io.lstat(path.join(state.root, relative));
  if (relative && ignored(relative, metadata.isDirectory(), frames)) return;
  if (metadata.isSymbolicLink()) {
    state.skippedFiles.push(relative);
    state.diagnostics.push(diagnostic(relative, 'WW_SYMLINK', 'Symbolic link was skipped. Select its regular source location explicitly.', 'warning'));
  } else if (metadata.isDirectory()) {
    if (state.directories.size >= 500 && !state.directories.has(relative)) {
      state.coverage.limitFailures++;
      state.diagnostics.push(diagnostic(relative, 'WW_LIMIT', 'Lint traverses at most 500 directories. Select smaller source paths.'));
      state.stopped = true;
      return;
    }
    state.directories.add(relative);
    if (relative) await regularTarget(state.root, relative, state.io);
    const childrenRules = await directoryRules(state, relative, frames);
    const children = await state.io.readdir(path.join(state.root, relative));
    for (const child of children.sort(compare)) {
      if (state.stopped) break;
      await visit(state, relative ? `${relative}/${child}` : child, childrenRules);
    }
  } else if (metadata.isFile() && EXTENSIONS.has(path.extname(relative))) await loadSource(state, relative, metadata);
}

async function selectPath(state, relative) {
  if (!relative) return visit(state, '', []);
  const target = await regularTarget(state.root, relative, state.io);
  const metadata = await state.io.lstat(target);
  if (!metadata.isDirectory() && !(metadata.isFile() && EXTENSIONS.has(path.extname(relative)))) {
    throw new WerewolfError('WW_PATH', `Select a source file or directory: ${relative}.`, { exitCode: 2 });
  }
  let frames = await directoryRules(state, '', []);
  const parts = relative.split('/');
  for (let index = 0; index < parts.length - 1; index++) {
    const ancestor = parts.slice(0, index + 1).join('/');
    if (EXCLUDED.has(parts[index]) || ignored(ancestor, true, frames)) return;
    frames = await directoryRules(state, ancestor, frames);
  }
  await visit(state, relative, frames);
}

/** Shared bounded reads. Source-only core.lint still accepts supplied contents. */
export async function readProjectFiles({ root, paths = [], exclude = [], signal } = {}, { fs: io = fs } = {}) {
  if (typeof root !== 'string' || !path.isAbsolute(root) || !Array.isArray(paths) || paths.length > 500
    || paths.some(item => typeof item !== 'string') || !Array.isArray(exclude)) {
    throw new WerewolfError('WW_ARGUMENT', 'Scanning requires an absolute root and at most 500 relative paths.', { exitCode: 2 });
  }
  checkCancellation(signal);
  const canonicalRoot = await io.realpath(root);
  const state = { root: canonicalRoot, io, signal, exclude: new Set(exclude.map(validateRelativePath)), files: [], guards: new Map(),
    diagnostics: [], skippedFiles: [], coverage: { limitFailures: 0 }, visited: new Set(), directories: new Set(), selected: 0, entries: 0, stopped: false };
  for (const relative of [...new Set(paths.length ? paths.map(relativeSelection) : [''])].sort(compare)) {
    if (state.stopped) break;
    await selectPath(state, relative);
  }
  state.files.sort((a, b) => compare(a.path, b.path));
  state.diagnostics.sort((a, b) => compare(a.file, b.file));
  return { files: state.files, guards: [...state.guards.values()], diagnostics: state.diagnostics,
    skippedFiles: state.skippedFiles.sort(compare), coverage: state.coverage };
}
