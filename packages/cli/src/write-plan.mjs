import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath, validateRelativePath } from '../../core/src/path-policy.mjs';

const equalBytes = (left, right) => left === null || right === null ? left === right : left.equals(right);
const conflict = file => new WerewolfError('WW_CONFLICT', `${file} changed after planning. Review the file and retry the npx werewolf-ui command.`, { details: { path: file } });
const invalidPlan = message => new WerewolfError('WW_WRITE_PLAN', message, { exitCode: 2 });

export async function readPlanFile(root, relativePath, io = fs) {
  const target = await resolveProjectPath({ root, relativePath });
  try {
    const metadata = await io.lstat(target);
    if (!metadata.isFile()) throw new WerewolfError('WW_PATH', `Write target ${relativePath} must be a regular file, not a directory or symbolic link.`, { exitCode: 2 });
    return await io.readFile(target);
  } catch (cause) {
    if (cause.code === 'ENOENT') return null;
    throw cause;
  }
}

function validateEntries(plan, overwrite) {
  if (!plan || !Array.isArray(plan.files) || !Array.isArray(plan.conflicts)) throw invalidPlan('WritePlan requires ordered files and conflicts.');
  if (!Array.isArray(overwrite) || overwrite.some(file => typeof file !== 'string')) throw invalidPlan('overwrite must explicitly list generated or component paths.');
  const files = plan.files.map(file => {
    const normalized = validateRelativePath(file.path);
    const absentGuard = file.before === null && file.after === null && file.ownership === 'user-managed-block';
    if (!(file.before === null || Buffer.isBuffer(file.before)) || !(absentGuard || Buffer.isBuffer(file.after))
      || !['generated', 'component', 'user-managed-block'].includes(file.ownership)) throw invalidPlan(`Invalid write entry for ${normalized}. Expected exact bytes and a supported ownership.`);
    return { ...file, path: normalized, before: file.before === null ? null : Buffer.from(file.before), after: file.after === null ? null : Buffer.from(file.after) };
  });
  const targets = files.map(file => file.path);
  if (new Set(targets).size !== targets.length || targets.some(file => targets.some(other => other.startsWith(file + '/')))) throw invalidPlan('Write targets must be unique and cannot contain another file target.');
  const unresolved = plan.conflicts.filter(item => !overwrite.includes(item.path) || !files.some(file => file.path === item.path && file.ownership !== 'user-managed-block'));
  if (unresolved.length) throw new WerewolfError('WW_CONFLICT', unresolved.map(item => `${item.path}: ${item.message}`).join('\n'), { details: { conflicts: unresolved } });
  for (const selected of overwrite) {
    if (!files.some(file => file.path === selected && file.ownership !== 'user-managed-block')) throw invalidPlan(`Cannot overwrite unmanaged path ${selected}.`);
  }
  return files;
}

async function physicalTarget(root, file) {
  let ancestor = await resolveProjectPath({ root, relativePath: file });
  const missing = [];
  for (;;) {
    try { return path.join(await fs.realpath(ancestor), ...missing); }
    catch (cause) {
      if (cause.code !== 'ENOENT') throw cause;
      missing.unshift(path.basename(ancestor));
      ancestor = path.dirname(ancestor);
    }
  }
}

async function preflight(root, files, io) {
  const physical = [];
  for (const file of files) {
    const current = await readPlanFile(root, file.path, io);
    if (!equalBytes(current, file.before)) throw conflict(file.path);
    physical.push(await physicalTarget(root, file.path));
  }
  if (new Set(physical).size !== physical.length || physical.some(file => physical.some(other => other.startsWith(file + path.sep)))) throw invalidPlan('Write targets alias or contain another target through symbolic link directories.');
  return physical;
}

async function ensureParents(root, directory, created, io) {
  const parts = path.relative(root, directory).split(path.sep).filter(Boolean);
  let parent = root;
  for (const part of parts) {
    parent = path.join(parent, part);
    await resolveProjectPath({ root, relativePath: path.relative(root, parent) });
    try { await io.mkdir(parent); created.push(parent); }
    catch (cause) { if (cause.code !== 'EEXIST') throw cause; }
  }
}

async function stageBytes(target, bytes, suffix, mode, temporary, io) {
  const staged = path.join(path.dirname(target), `.${path.basename(target)}.werewolf-${randomUUID()}.${suffix}`);
  const handle = await io.open(staged, 'wx', mode);
  temporary.add(staged);
  try { await handle.writeFile(bytes); if (mode !== undefined) await handle.chmod(mode); await handle.sync(); }
  finally { await handle.close(); }
  return staged;
}

async function stageFile(root, file, state, io) {
  const target = await resolveProjectPath({ root, relativePath: file.path });
  await ensureParents(root, path.dirname(target), state.created, io);
  const mode = file.before === null ? undefined : (await io.stat(target)).mode & 0o777;
  const backup = file.before === null ? null : await stageBytes(target, file.before, 'backup', mode, state.temporary, io);
  const staged = await stageBytes(target, file.after, 'stage', mode, state.temporary, io);
  return { ...file, target, staged, backup, physical: await physicalTarget(root, file.path) };
}

async function rollback(root, committed, io) {
  const failures = [];
  for (const file of [...committed].reverse()) {
    try {
      await resolveProjectPath({ root, relativePath: file.path });
      if (!equalBytes(await readPlanFile(root, file.path, io), file.after) || await physicalTarget(root, file.path) !== file.physical) throw conflict(file.path);
      if (file.backup === null) await io.unlink(file.target);
      else await io.rename(file.backup, file.target);
    } catch (cause) { failures.push({ path: file.path, backup: file.backup, message: cause.message }); }
  }
  return failures;
}

async function cleanup(root, state, retained, io) {
  const failures = [];
  for (const file of state.temporary) {
    if (retained.has(file)) continue;
    try {
      await resolveProjectPath({ root, relativePath: path.relative(root, file) });
      await io.unlink(file);
    } catch (cause) { if (cause.code !== 'ENOENT') failures.push({ path: file, message: cause.message }); }
  }
  for (const directory of [...state.created].reverse()) {
    try {
      await resolveProjectPath({ root, relativePath: path.relative(root, directory) });
      await io.rmdir(directory);
    } catch (cause) { if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes(cause.code)) failures.push({ path: directory, message: cause.message }); }
  }
  return failures;
}

async function checkCommitState(root, files, committed, initialTargets, io) {
  const written = new Set(committed.map(file => file.path));
  const expected = files.map(file => written.has(file.path) ? { ...file, before: file.after } : file);
  const targets = await preflight(root, expected, io);
  if (targets.some((target, index) => target !== initialTargets[index])) throw new WerewolfError('WW_PATH', 'Write target changed through a symbolic link after planning.', { exitCode: 2 });
}

export async function preflightWritePlan({ project, plan, overwrite = [] }, { fs: io = fs } = {}) {
  const files = validateEntries(plan, overwrite);
  const root = await fs.realpath(project.root);
  return preflight(root, files, io);
}

/** Preflight all entries, stage beside each destination, then commit with byte guards. */
export async function applyWritePlan({ project, plan, overwrite = [] }, { fs: io = fs, signal } = {}) {
  const checkCancelled = () => { if (signal?.aborted) throw new WerewolfError('WW_CANCELLED', 'File transaction was cancelled.', { exitCode: 130 }); };
  checkCancelled();
  const files = validateEntries(plan, overwrite);
  const root = await fs.realpath(project.root);
  const initialTargets = await preflight(root, files, io);
  const changed = files.filter(file => !equalBytes(file.before, file.after));
  const state = { temporary: new Set(), created: [] };
  const committed = [];
  let failure;
  let rollbackFailures = [];
  try {
    const staged = [];
    for (const file of changed) { checkCancelled(); staged.push(await stageFile(root, file, state, io)); }
    for (const file of staged) {
      checkCancelled();
      await checkCommitState(root, files, committed, initialTargets, io);
      checkCancelled();
      await io.rename(file.staged, file.target);
      committed.push(file);
    }
    await checkCommitState(root, files, committed, initialTargets, io);
    checkCancelled();
  } catch (cause) { failure = cause; rollbackFailures = await rollback(root, committed, io); }
  const retained = new Set(rollbackFailures.map(item => item.backup));
  const cleanupFailures = await cleanup(root, state, retained, io);
  if (failure || cleanupFailures.length) {
    if (failure instanceof WerewolfError && !rollbackFailures.length && !cleanupFailures.length) throw failure;
    throw new WerewolfError('WW_WRITE', `File transaction failed: ${failure?.message ?? 'temporary-file cleanup failed'}.${rollbackFailures.length ? ' Some files could not be restored; retained backups are listed in diagnostics.' : ''}`, { cause: failure, details: { rollbackFailures, cleanupFailures } });
  }
  return { changedFiles: changed.map(file => file.path), skippedFiles: files.filter(file => equalBytes(file.before, file.after)).map(file => file.path) };
}
