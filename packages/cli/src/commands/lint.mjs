import { applyFixes } from '../../../core/src/lint/fix.mjs';
import { checkCancellation } from '../../../core/src/project-files.mjs';
import { WerewolfError } from '../../../core/src/errors.mjs';
import { loadLintFiles, verifyLintSources } from '../files.mjs';
import { applyWritePlan } from '../write-plan.mjs';

const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const guardEntry = record => ({ path: record.path, before: record.bytes ?? record.before, after: record.bytes ?? record.before, ownership: 'user-managed-block' });
const incomplete = report => report.coverage.parseFailures || report.coverage.limitFailures
  || report.diagnostics.some(item => ['WW_TRUNCATED', 'WW_ENCODING'].includes(item.code));

async function analyze(core, loaded, files, signal, reportUnusedIgnores = false) {
  checkCancellation(signal);
  const result = await core.lint({ files, options: { seed: loaded.seed, ...(reportUnusedIgnores ? { reportUnusedIgnores: true } : {}) } });
  checkCancellation(signal);
  const combined = [...result.diagnostics, ...loaded.diagnostics].sort((a, b) => compare(a.file, b.file) || a.offsets.start - b.offsets.start || compare(a.code, b.code));
  const diagnostics = combined.length <= 1000 ? combined : [...combined.slice(0, 999), {
    ...combined[999], code: 'WW_TRUNCATED', severity: 'warning', fix: null, suggestions: [],
    message: `Diagnostic limit reached. ${combined.length - 999} additional diagnostics omitted; select smaller paths.`,
  }];
  return { ...result, coverage: { ...result.coverage, limitFailures: result.coverage.limitFailures + loaded.coverage.limitFailures },
    diagnostics };
}

export async function lint({ project, core, paths = [], fix = false, reportUnusedIgnores = false }, io = {}) {
  const loaded = await loadLintFiles({ project, paths, signal: io.signal }, io);
  let report = await analyze(core, loaded, loaded.files, io.signal, reportUnusedIgnores);
  let applied = [];
  let changedFiles = [];
  if (fix && !incomplete(report)) {
    const repaired = loaded.files.map(file => {
      const changes = applyFixes({ source: file.content, diagnostics: report.diagnostics.filter(item => item.file === file.path) });
      applied.push(...changes.applied);
      return { ...file, content: changes.content };
    });
    if (applied.length) {
      const final = await analyze(core, loaded, repaired, io.signal, reportUnusedIgnores);
      if (final.coverage.parseFailures > report.coverage.parseFailures || final.diagnostics.some(item => item.code === 'WW_PARSE')) {
        throw new WerewolfError('WW_FIX_PARSE', 'Reanalysis found a parser failure after proposed fixes. No source files were written.');
      }
      if (incomplete(final)) throw new WerewolfError('WW_FIX_INVALID', 'Proposed fixes cannot be completely reanalyzed. No source files were written.');
      await verifyLintSources(project, loaded, io);
      checkCancellation(io.signal);
      const guards = [...loaded.guards, ...loaded.controls].map(guardEntry);
      const entries = repaired.map(file => ({ path: file.path, before: file.bytes, after: Buffer.from(file.content), ownership: 'user-managed-block' }));
      changedFiles = (await applyWritePlan({ project, plan: { files: [...entries, ...guards], conflicts: [] } }, io)).changedFiles;
      report = final;
    }
  }
  return { ...report, changedFiles, skippedFiles: loaded.skippedFiles, applied, remaining: report.diagnostics };
}
