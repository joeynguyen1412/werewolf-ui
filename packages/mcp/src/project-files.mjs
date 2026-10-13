import fs from 'node:fs/promises';
import path from 'node:path';
import { validateRelativePath, resolveProjectPath } from '../../core/src/path-policy.mjs';
import { readProjectFiles, checkCancellation } from '../../core/src/project-files.mjs';
import { WerewolfError } from '../../core/src/errors.mjs';

const EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.css', '.mjs']);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

async function confinedRealpath(root, target) {
  const resolved = await fs.realpath(target);
  const relative = path.relative(root, resolved);
  if ((target === root && resolved !== root) || path.isAbsolute(relative) || relative === '..' || relative.startsWith(`..${path.sep}`)) {
    throw new WerewolfError('WW_PATH', 'The configured project root or selected source path changed scope.', { exitCode: 2 });
  }
  return resolved;
}

export async function canonicalProjectRoot(root) {
  try {
    if (typeof root !== 'string' || !root) throw new Error('Missing root.');
    const canonical = await fs.realpath(root);
    if (!(await fs.stat(canonical)).isDirectory()) throw new Error('Not a directory.');
    return canonical;
  } catch (cause) {
    throw new WerewolfError('WW_PATH', 'MCP requires an existing project directory. Use npx werewolf-ui mcp --cwd <path>.', { exitCode: 2, cause });
  }
}

export async function readLintPaths({ root, paths, signal }) {
  checkCancellation(signal);
  const normalized = paths.map(validateRelativePath);
  try {
    await confinedRealpath(root, root);
    for (const relativePath of normalized) {
      checkCancellation(signal);
      if (!EXTENSIONS.has(path.extname(relativePath))) throw new WerewolfError('WW_PATH', `Select an explicit supported source file: ${relativePath}.`, { exitCode: 2 });
      const target = await resolveProjectPath({ root, relativePath, mustExist: true });
      if (!(await fs.lstat(target)).isFile()) throw new WerewolfError('WW_PATH', `Select a regular source file: ${relativePath}.`, { exitCode: 2 });
    }
    const loaded = await readProjectFiles({ root, paths: normalized, signal }, {
      fs: { ...fs, realpath: target => confinedRealpath(root, target) },
    });
    await confinedRealpath(root, root);
    return loaded;
  } catch (cause) {
    if (cause instanceof WerewolfError && cause.code !== 'WW_PATH') throw cause;
    throw new WerewolfError('WW_PATH', 'Cannot read the selected source files inside the configured project root.', { exitCode: 2, cause });
  }
}

export function mergeReadDiagnostics(report, loaded) {
  const combined = [...report.diagnostics, ...loaded.diagnostics].sort((a, b) => compare(a.file, b.file) || a.offsets.start - b.offsets.start || compare(a.code, b.code));
  const diagnostics = combined.length <= 1000 ? combined : [...combined.slice(0, 999), {
    ...combined[999], code: 'WW_TRUNCATED', severity: 'warning', fix: null, suggestions: [],
    message: `Diagnostic limit reached. ${combined.length - 999} additional diagnostics omitted; select smaller paths.`,
  }];
  return { ...report, diagnostics, coverage: { ...report.coverage, limitFailures: report.coverage.limitFailures + loaded.coverage.limitFailures } };
}
