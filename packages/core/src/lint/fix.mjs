import { WerewolfError } from '../errors.mjs';

const invalid = message => new WerewolfError('WW_FIX_INVALID', message);
function splitsSurrogate(source, offset) {
  return offset > 0 && offset < source.length && /[\uD800-\uDBFF]/.test(source[offset - 1]) && /[\uDC00-\uDFFF]/.test(source[offset]);
}

/** Mechanical edits only. Callers supply metadata from linting these exact bytes. */
export function applyFixes({ source, diagnostics } = {}) {
  if (typeof source !== 'string' || !Array.isArray(diagnostics)) throw invalid('Fixes require original source and diagnostics.');
  const edits = [];
  const remaining = [];
  for (const diagnostic of diagnostics) {
    const fix = diagnostic?.fix;
    if (fix == null) { remaining.push(diagnostic); continue; }
    const { start, end, replacement, original } = fix;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > source.length
      || typeof replacement !== 'string' || splitsSurrogate(source, start) || splitsSurrogate(source, end)
      || (original !== undefined && original !== source.slice(start, end))) throw invalid('An edit does not match the original source range.');
    if (source.slice(start, end) === replacement) { remaining.push(diagnostic); continue; }
    const duplicate = edits.find(item => item.fix.start === start && item.fix.end === end && item.fix.replacement === replacement);
    if (!duplicate) edits.push(diagnostic);
  }
  edits.sort((a, b) => a.fix.start - b.fix.start || a.fix.end - b.fix.end);
  for (let index = 1; index < edits.length; index++) {
    if (edits[index].fix.start < edits[index - 1].fix.end) throw new WerewolfError('WW_FIX_OVERLAP', 'Overlapping edits cannot be applied safely.');
  }
  let content = source;
  for (const { fix } of [...edits].reverse()) content = content.slice(0, fix.start) + fix.replacement + content.slice(fix.end);
  return { content, applied: edits, remaining };
}
