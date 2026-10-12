import path from 'node:path';
import { extractJavaScript } from './extract-js.mjs';
import { extractCss } from './extract-css.mjs';
import { WerewolfError } from '../errors.mjs';

export const DEFAULT_CLASS_HELPERS = Object.freeze([
  Object.freeze({ name: 'cn', kind: 'merge' }),
  Object.freeze({ name: 'cva', kind: 'variant' }),
]);

export function normalizeHelpers(helpers = DEFAULT_CLASS_HELPERS) {
  if (!Array.isArray(helpers) || helpers.some(helper => !helper ||
    typeof helper.name !== 'string' || !helper.name || !['merge', 'variant'].includes(helper.kind) ||
    (helper.module !== undefined && typeof helper.module !== 'string'))) {
    throw new WerewolfError('WW_ARGUMENT', 'Class helpers require a name, merge or variant kind, and an optional module.');
  }
  return helpers.map(helper => Object.freeze({ ...helper }));
}

export function tokenizeClasses(value) {
  const tokens = [];
  const stack = [];
  let quote;
  let start = 0;
  for (let index = 0; index <= value.length; index++) {
    const char = value[index];
    if (char === '\\') { index++; continue; }
    if (quote) { if (char === quote) quote = undefined; continue; }
    if (stack.length && (char === '"' || char === "'")) { quote = char; continue; }
    if ('[({'.includes(char) && char !== undefined) stack.push(char);
    if (']})'.includes(char) && char !== undefined) stack.pop();
    if (index === value.length || (!stack.length && /\s/.test(char))) {
      if (index > start) tokens.push({ value: value.slice(start, index), start, end: index });
      start = index + 1;
    }
  }
  return tokens;
}

function lineStarts(content) {
  const starts = [0];
  for (let index = 0; index < content.length; index++) {
    if (content[index] === '\r' && content[index + 1] === '\n') index++;
    if (/[\r\n\u2028\u2029]/.test(content[index])) starts.push(index + 1);
  }
  return starts;
}

function point(starts, offset) {
  let low = 0;
  let high = starts.length;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (starts[middle] <= offset) low = middle;
    else high = middle;
  }
  return { line: low + 1, column: offset - starts[low] + 1 };
}

export function sourceMapping(value, start) {
  return { value, spans: Array.from({ length: value.length }, (_, index) => ({ start: start + index, end: start + index + 1, editable: true })) };
}

function appendDecoded(mapping, value, start, end, editable = true) {
  mapping.value += value;
  for (let index = 0; index < value.length; index++) mapping.spans.push({ start, end, editable });
}

function jsEscape(raw, index) {
  const next = raw[index + 1];
  const simple = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
  if (next === '\r' || next === '\n') return { value: '', length: next === '\r' && raw[index + 2] === '\n' ? 3 : 2 };
  const codePoint = /^\\u\{([\da-f]+)\}/i.exec(raw.slice(index));
  if (codePoint && Number.parseInt(codePoint[1], 16) <= 0x10ffff) return { value: String.fromCodePoint(Number.parseInt(codePoint[1], 16)), length: codePoint[0].length };
  const hex = /^\\(?:u([\da-f]{4})|x([\da-f]{2}))/i.exec(raw.slice(index));
  if (hex) return { value: String.fromCharCode(Number.parseInt(hex[1] ?? hex[2], 16)), length: hex[0].length };
  if (/[0-7]/.test(next ?? '')) {
    const octal = /^\\([0-7]{1,3})/.exec(raw.slice(index));
    if (octal && (next !== '0' || /\d/.test(raw[index + 2] ?? ''))) return { value: String.fromCharCode(Number.parseInt(octal[1], 8)), length: octal[0].length, editable: false };
  }
  return { value: simple[next] ?? next ?? '', length: 2 };
}

function jsxEntity(raw, index) {
  const entity = /^&(?:#(\d+)|#x([\da-f]+)|([a-z][\da-z]+));/i.exec(raw.slice(index));
  if (!entity) return;
  const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  const code = entity[1] ? Number(entity[1]) : entity[2] ? Number.parseInt(entity[2], 16) : undefined;
  const value = code !== undefined && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
    ? String.fromCodePoint(code) : Object.hasOwn(names, entity[3]) ? names[entity[3]] : undefined;
  return { value: value ?? entity[0], length: entity[0].length, editable: value !== undefined };
}

export function literalMapping(raw, start, mode = 'js', expected) {
  const mapping = { value: '', spans: [], unresolved: [] };
  for (let index = 0; index < raw.length;) {
    const decoded = mode === 'jsx' && raw[index] === '&' ? jsxEntity(raw, index)
      : mode !== 'jsx' && raw[index] === '\\' ? jsEscape(raw, index) : undefined;
    if (decoded) {
      appendDecoded(mapping, decoded.value, start + index, start + index + decoded.length, decoded.editable);
      if (mode === 'jsx' && decoded.editable === false) mapping.unresolved.push({ start: start + index, end: start + index + decoded.length });
      index += decoded.length;
    } else if (mode === 'template' && raw[index] === '\r') {
      const length = raw[index + 1] === '\n' ? 2 : 1;
      appendDecoded(mapping, '\n', start + index, start + index + length);
      index += length;
    } else {
      appendDecoded(mapping, raw[index], start + index, start + index + 1);
      index++;
    }
  }
  if (expected !== undefined && expected !== mapping.value) {
    return { value: expected, spans: Array.from({ length: expected.length }, () => ({ start, end: start + raw.length, editable: false })) };
  }
  return mapping;
}

export function decodeCssMapping(mapping) {
  const decoded = { value: '', spans: [] };
  for (let index = 0; index < mapping.value.length;) {
    if (mapping.value[index] !== '\\') {
      decoded.value += mapping.value[index];
      decoded.spans.push(mapping.spans[index++]);
      continue;
    }
    const raw = mapping.value.slice(index);
    const hex = /^\\([\da-f]{1,6})(?:\r\n|[\t\n\r\f ])?/i.exec(raw);
    const continuation = /^\\(?:\r\n|[\r\n\f])/.exec(raw);
    const length = hex?.[0].length ?? continuation?.[0].length ?? Math.min(2, raw.length);
    const code = hex ? Number.parseInt(hex[1], 16) : undefined;
    const value = continuation ? '' : hex ? (code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : '\ufffd') : raw[1] ?? '\ufffd';
    const first = mapping.spans[index];
    const last = mapping.spans[index + length - 1];
    const editable = mapping.spans.slice(index, index + length).every(span => span.editable);
    appendDecoded(decoded, value, first.start, last.end, editable);
    index += length;
  }
  return decoded;
}

function mappedOffsets(mapping, start, end) {
  const first = mapping.spans[start];
  const last = mapping.spans[end - 1];
  if (!first || !last) return;
  const offsets = { start: first.start, end: last.end };
  const splitsStart = start > 0 && mapping.spans[start - 1].end > first.start;
  const splitsEnd = end < mapping.spans.length && mapping.spans[end].start < last.end;
  const editable = !splitsStart && !splitsEnd && mapping.spans.slice(start, end).every(span => span.editable);
  return { offsets, editOffsets: editable ? { ...offsets } : null };
}

export function createSiteCollector(file, content) {
  const starts = lineStarts(content);
  const result = { sites: [], diagnostics: [], coverage: { staticSites: 0, dynamicSites: 0, parseFailures: 0, limitFailures: 0 } };
  const location = offsets => ({ offsets, range: { start: point(starts, offsets.start), end: point(starts, offsets.end) } });
  function diagnostic(code, severity, message, start, end = start) {
    const offsets = { start: Math.max(0, Math.min(content.length, start)), end: Math.max(0, Math.min(content.length, end)) };
    result.diagnostics.push({ code, severity, file, ...location(offsets), message, suggestions: [], fix: null });
  }
  function add(kind, mapping, context, property, bounds = {}) {
    result.coverage.staticSites++;
    for (const unresolved of mapping.unresolved ?? []) {
      result.coverage.dynamicSites++;
      diagnostic('WW_DYNAMIC', 'warning', 'Cannot reliably decode this JSX entity. Inspect its rendered class value separately.', unresolved.start, unresolved.end);
    }
    const candidates = kind === 'class' ? tokenizeClasses(mapping.value) : [{ value: mapping.value, start: 0, end: mapping.value.length }];
    for (const candidate of candidates) {
      if (mapping.spans.slice(candidate.start, candidate.end).some(span => span.dynamic)) continue;
      if (candidate.start < (bounds.start ?? 0) || candidate.end > (bounds.end ?? mapping.value.length)) continue;
      const mapped = mappedOffsets(mapping, candidate.start, candidate.end);
      if (!mapped) continue;
      const unresolved = mapping.unresolved?.some(span => span.start < mapped.offsets.end && span.end > mapped.offsets.start);
      result.sites.push({ kind, value: candidate.value, ...(property === undefined ? {} : { property }),
        ...location(mapped.offsets), editOffsets: mapped.editOffsets, context: unresolved ? { ...context, unresolved: true } : context });
    }
  }
  return { result, add, diagnostic, dynamic(start, end) {
    result.coverage.dynamicSites++;
    diagnostic('WW_DYNAMIC', 'warning', 'Cannot statically resolve this style expression. Use a literal or inspect its runtime styles separately.', start, end);
  } };
}

export function extractStyleSites({ path: file, content, classHelpers }) {
  if (typeof file !== 'string' || typeof content !== 'string') throw new WerewolfError('WW_ARGUMENT', 'Style extraction requires a file path and source text.');
  const helpers = normalizeHelpers(classHelpers);
  const collector = createSiteCollector(file, content);
  if (Buffer.byteLength(content, 'utf8') > 1024 * 1024) {
    collector.result.coverage.limitFailures++;
    collector.diagnostic('WW_LIMIT', 'error', 'Source exceeds the 1 MiB file limit.', 0);
  } else {
    try {
      if (path.extname(file).toLowerCase() === '.css') extractCss({ file, content, collector });
      else extractJavaScript({ file, content, classHelpers: helpers, collector });
    } catch (error) {
      if (!(error instanceof RangeError) || !/call stack/i.test(error.message)) throw error;
      collector.result.sites = [];
      collector.result.diagnostics = [];
      collector.result.coverage = { staticSites: 0, dynamicSites: 0, parseFailures: 0, limitFailures: 1 };
      collector.diagnostic('WW_LIMIT', 'error', 'Source nesting exceeds parser capacity. Split this file into smaller expressions.', 0);
    }
  }
  collector.result.sites.sort((a, b) => a.offsets.start - b.offsets.start);
  collector.result.diagnostics.sort((a, b) => a.offsets.start - b.offsets.start || a.code.localeCompare(b.code));
  return collector.result;
}
