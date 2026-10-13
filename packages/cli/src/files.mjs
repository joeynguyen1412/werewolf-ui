import fs from 'node:fs/promises';
import { readProjectFiles, checkCancellation } from '../../core/src/project-files.mjs';
import { resolveProjectPath } from '../../core/src/path-policy.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';
import { readPlanFile } from './write-plan.mjs';
import { seedChoices } from './seed.mjs';
import { validateConfig } from './project-config.mjs';

function verifyDetectedConfig(before, project) {
  if (before === null) return;
  let stored;
  try { stored = JSON.parse(before.toString('utf8').replace(/^\uFEFF/, '')); }
  catch (cause) { throw new WerewolfError('WW_PROJECT_CONFIG', `Cannot parse werewolf.json: ${cause.message}`, { exitCode: 2, cause }); }
  validateConfig(stored, { stored: true });
  for (const key of ['css', 'seed', 'output']) {
    if (stored[key] !== undefined && stored[key].replaceAll('\\', '/') !== project.config[key].replaceAll('\\', '/')) {
      throw new WerewolfError('WW_CONFLICT', `werewolf.json ${key} changed after project detection. Retry npx werewolf-ui lint.`);
    }
  }
}

export async function loadLintFiles({ project, paths, signal }, io = {}) {
  checkCancellation(signal);
  const controls = [];
  for (const file of ['werewolf.json', project.config.seed]) {
    const before = await readPlanFile(project.root, file, io.fs);
    const target = await resolveProjectPath({ root: project.root, relativePath: file });
    const physicalPath = before === null ? target : await (io.fs ?? fs).realpath(target);
    controls.push({ path: file, before, physicalPath });
  }
  verifyDetectedConfig(controls[0].before, project);
  const scanned = await readProjectFiles({ root: project.root, paths, exclude: [project.config.output], signal }, io);
  const seed = controls[1].before === null ? undefined : seedChoices(controls[1].before);
  return { ...scanned, controls, seed };
}

export async function verifyLintSources(project, loaded, io = {}) {
  const filesystem = io.fs ?? fs;
  for (const record of [...loaded.files, ...loaded.guards, ...loaded.controls]) {
    const before = record.bytes ?? record.before;
    if (before !== null) {
      const target = await resolveProjectPath({ root: project.root, relativePath: record.path, mustExist: true });
      if ((await filesystem.lstat(target)).size !== before.length) throw new WerewolfError('WW_CONFLICT', `${record.path} changed its byte length after scanning.`);
    }
    const current = await readPlanFile(project.root, record.path, filesystem);
    if (before === null ? current !== null : current === null || !before.equals(current)) {
      throw new WerewolfError('WW_CONFLICT', `${record.path} changed after lint scanning. Review it and retry npx werewolf-ui lint.`);
    }
    const target = await resolveProjectPath({ root: project.root, relativePath: record.path });
    if (before !== null && await filesystem.realpath(target) !== record.physicalPath) {
      throw new WerewolfError('WW_PATH', `${record.path} changed its physical target after scanning.`, { exitCode: 2 });
    }
  }
}
