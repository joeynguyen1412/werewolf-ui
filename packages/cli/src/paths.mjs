import fs from 'node:fs/promises';
import { WerewolfError } from '../../core/src/errors.mjs';
import { resolveProjectPath } from '../../core/src/path-policy.mjs';
export { resolveProjectPath } from '../../core/src/path-policy.mjs';

export async function resolveProjectPaths({ root, config }) {
  const paths = {};
  for (const key of ['css', 'seed', 'output']) {
    if (config[key] === undefined) continue;
    paths[key] = await resolveProjectPath({ root, relativePath: config[key], mustExist: key === 'css' });
  }
  paths.directories = {};
  for (const key of Object.keys(config.directories ?? {})) {
    paths.directories[key] = await resolveProjectPath({ root, relativePath: config.directories[key], mustExist: false });
  }
  const roles = Object.values(paths).filter(value => typeof value === 'string');
  const physical = await Promise.all(roles.map(async file => {
    try { return await fs.realpath(file); } catch (cause) { if (cause.code === 'ENOENT') return file; throw cause; }
  }));
  if (new Set(physical).size !== physical.length) throw new WerewolfError('WW_PROJECT_CONFIG', 'CSS, seed and output must be separate files.', { exitCode: 2 });
  for (const file of roles) await requireKind(file, 'file');
  for (const directory of Object.values(paths.directories)) await requireKind(directory, 'directory');
  return paths;
}

async function requireKind(file, kind) {
  let metadata;
  try { metadata = await fs.stat(file); }
  catch (cause) { if (cause.code === 'ENOENT') return; throw cause; }
  if (kind === 'file' ? !metadata.isFile() : !metadata.isDirectory()) {
    throw new WerewolfError('WW_PROJECT_CONFIG', `Expected a ${kind} at ${file}. Select a compatible target.`, { exitCode: 2 });
  }
}
