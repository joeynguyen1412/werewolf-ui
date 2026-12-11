import path from 'node:path';
import { extractStyleSites, normalizeHelpers } from './sites.mjs';
import { createUtilityCache, compare } from './utilities.mjs';
import { evaluateRules, RULE_CODES } from './rules.mjs';
import { placeholderDiagnostics } from './content.mjs';
import { applyIgnores } from './ignores.mjs';
import { WerewolfError } from '../errors.mjs';

/** Internal source extraction, shared by the public source-only linter. */
export function createStyleAnalyzer({ dataVersion, classHelpers } = {}) {
  if (typeof dataVersion !== 'string' || !dataVersion.trim()) throw new WerewolfError('WW_ARGUMENT', 'Style analyzer requires a package data version.');
  const helpers = normalizeHelpers(classHelpers);
  return Object.freeze({ dataVersion, extractStyleSites(file) {
    return { dataVersion, ...extractStyleSites({ ...file, classHelpers: helpers }) };
  } });
}

function validateInput(files, options) {
  if (!Array.isArray(files) || files.some(file => !file || typeof file.path !== 'string' || !file.path || typeof file.content !== 'string')) {
    throw new WerewolfError('WW_ARGUMENT', 'Lint requires files with a path and supplied source text.');
  }
  if (new Set(files.map(file => file.path)).size !== files.length) throw new WerewolfError('WW_ARGUMENT', 'Lint file paths must be unique.');
  if (!options || typeof options !== 'object' || Array.isArray(options)) throw new WerewolfError('WW_ARGUMENT', 'Lint options must be an object.');
  const { rules = RULE_CODES, maxDiagnostics = 1000, reportUnusedIgnores = false } = options;
  if (!Array.isArray(rules) || rules.some(code => !RULE_CODES.includes(code))) throw new WerewolfError('WW_ARGUMENT', 'Lint rules must contain supported rule codes.');
  if (!Number.isInteger(maxDiagnostics) || maxDiagnostics < 1 || maxDiagnostics > 1000) throw new WerewolfError('WW_ARGUMENT', 'maxDiagnostics must be an integer from 1 to 1000.');
  if (typeof reportUnusedIgnores !== 'boolean') throw new WerewolfError('WW_ARGUMENT', 'reportUnusedIgnores must be a boolean.');
  return { rules: new Set(rules), maxDiagnostics, reportUnusedIgnores };
}

function boundaryDiagnostic(file, code, severity, message) {
  return { code, severity, file, offsets: { start: 0, end: 0 }, range: { start: { line: 1, column: 1 }, end: { line: 1, column: 1 } }, message, suggestions: [], fix: null };
}

export function createLinter(assets) {
  const getUtilities = createUtilityCache(assets);
  return async function lint({ files, options = {} } = {}) {
    const { rules, maxDiagnostics, reportUnusedIgnores } = validateInput(files, options);
    const helpers = normalizeHelpers(options.classHelpers);
    const utilities = await getUtilities(options.seed);
    const coverage = { staticSites: 0, dynamicSites: 0, parseFailures: 0, limitFailures: 0 };
    const diagnostics = [];
    const ordered = [...files].sort((a, b) => compare(a.path, b.path));
    for (const file of ordered.slice(0, 500)) {
      const extracted = extractStyleSites({ ...file, classHelpers: helpers });
      for (const key of Object.keys(coverage)) coverage[key] += extracted.coverage[key];
      const fileDiagnostics = [
        ...extracted.diagnostics,
        ...evaluateRules({ sites: extracted.sites, file: file.path, utilities,
          unresolved: extracted.diagnostics.filter(diagnostic => diagnostic.code === 'WW_DYNAMIC') }).filter(diagnostic => rules.has(diagnostic.code)),
      ];
      const failed = extracted.coverage.parseFailures || extracted.coverage.limitFailures;
      if (rules.has('WW_PLACEHOLDER') && !failed) fileDiagnostics.push(...placeholderDiagnostics(file));
      if (failed) {
        diagnostics.push(...fileDiagnostics);
      } else {
        const activeRules = new Set([...rules, 'WW_DYNAMIC']);
        if (path.extname(file.path).toLowerCase() === '.css') activeRules.delete('WW_PLACEHOLDER');
        diagnostics.push(...applyIgnores({ file: file.path, content: file.content, diagnostics: fileDiagnostics, activeRules, reportUnusedIgnores }));
      }
    }
    if (ordered.length > 500) {
      coverage.limitFailures += ordered.length - 500;
      diagnostics.push(boundaryDiagnostic(ordered[500].path, 'WW_LIMIT', 'error', 'Lint accepts at most 500 supplied files. Split this invocation.'));
    }
    diagnostics.sort((a, b) => compare(a.file, b.file) || a.offsets.start - b.offsets.start || compare(a.code, b.code));
    const omitted = diagnostics[maxDiagnostics - 1];
    const bounded = diagnostics.length > maxDiagnostics ? [...diagnostics.slice(0, maxDiagnostics - 1),
      { ...boundaryDiagnostic(omitted.file, 'WW_TRUNCATED', 'warning', `Diagnostic limit reached. ${diagnostics.length - maxDiagnostics + 1} diagnostics omitted; rerun on fewer files.`), offsets: omitted.offsets, range: omitted.range }] : diagnostics;
    return { schemaVersion: 1, dataVersion: assets.dataVersion, checkedFiles: ordered.slice(0, 500).map(file => file.path), diagnostics: bounded, coverage };
  };
}
