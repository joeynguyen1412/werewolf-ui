import fs from 'node:fs/promises';
import path from 'node:path';
import { WerewolfError } from './errors.mjs';

export function validateRelativePath(relativePath) {
  if (typeof relativePath !== 'string' || relativePath.length === 0 || /[\0:]/.test(relativePath)
    || /^[\\/]/.test(relativePath) || relativePath.split(/[\\/]/).some(part => !part || part === '..' || part === '.')) {
    throw new WerewolfError('WW_PATH', `Expected a non-empty project-relative path without traversal: ${JSON.stringify(relativePath)}.`, { exitCode: 2 });
  }
  return relativePath.replaceAll('\\', '/');
}

function contains(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith(`..${path.sep}`));
}

export async function resolveProjectPath({ root, relativePath, mustExist = false }) {
  const normalized = validateRelativePath(relativePath);
  if (typeof root !== 'string' || !path.isAbsolute(root) || typeof mustExist !== 'boolean') {
    throw new WerewolfError('WW_PATH', 'Path resolution requires an absolute project root and boolean mustExist.', { exitCode: 2 });
  }
  try {
    const canonicalRoot = await fs.realpath(root);
    if (!(await fs.stat(canonicalRoot)).isDirectory()) throw new Error('Project root is not a directory.');
    const parts = normalized.split('/');
    let ancestor = canonicalRoot;
    for (let index = 0; index < parts.length; index++) {
      ancestor = path.join(ancestor, parts[index]);
      let metadata;
      try { metadata = await fs.lstat(ancestor); }
      catch (error) {
        if (error.code === 'ENOENT' && !mustExist) break;
        throw error;
      }
      const resolved = await fs.realpath(ancestor);
      if (!contains(canonicalRoot, resolved)) throw new Error('An ancestor resolves outside the selected project root.');
      if (index < parts.length - 1 && !(metadata.isSymbolicLink() ? await fs.stat(ancestor) : metadata).isDirectory()) {
        throw new Error('A path ancestor is not a directory.');
      }
    }
    return path.join(canonicalRoot, ...parts);
  } catch (cause) {
    throw new WerewolfError('WW_PATH', `Cannot resolve project path ${normalized}: ${cause.message}`, { exitCode: 2, cause, details: { relativePath: normalized } });
  }
}
