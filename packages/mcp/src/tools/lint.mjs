import { validatedHandler } from '../result.mjs';
import { checkCancellation } from '../../../core/src/project-files.mjs';
import { readLintPaths, mergeReadDiagnostics } from '../project-files.mjs';

export function lint(core, projectRoot) {
  return validatedHandler('lint', core, async ({ files, paths, rules }, { signal }) => {
    checkCancellation(signal);
    const loaded = paths === undefined ? null : await readLintPaths({ root: projectRoot, paths, signal });
    checkCancellation(signal);
    const report = await core.lint({ files: loaded?.files ?? files, options: rules === undefined ? {} : { rules } });
    checkCancellation(signal);
    return loaded ? mergeReadDiagnostics(report, loaded) : report;
  });
}
