import path from 'node:path';
import ts from 'typescript';
import { RULE_CODES } from './rules.mjs';

export const KNOWN_IGNORE_CODES = Object.freeze(new Set([...RULE_CODES, 'WW_DYNAMIC']));

const JS_GRAMMARS = {
  '.js': ts.ScriptKind.JS,
  '.mjs': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
  '.ts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
};
const DIRECTIVE_RE = /^werewolf-lint-disable-(next-line|line|file)(?:$|\s+([\s\S]*)|(:[\s\S]*))/;
const SCOPE_ORDER = { line: 0, 'next-line': 1, file: 2 };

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

function extractCssComments(content) {
  const comments = [];
  let quote;
  for (let index = 0; index < content.length; index++) {
    const char = content[index];
    if (quote) {
      if (char === '\\') { index++; continue; }
      if (char === quote) quote = undefined;
      continue;
    }
    if (char === '"' || char === "'") { quote = char; continue; }
    if (char === '/' && content[index + 1] === '*') {
      const start = index;
      const close = content.indexOf('*/', index + 2);
      const end = close === -1 ? content.length : close + 2;
      comments.push({ start, end, kind: 'block' });
      index = end - 1;
    }
  }
  return comments;
}

function extractJsComments(file, content) {
  const grammar = JS_GRAMMARS[path.extname(file).toLowerCase()];
  if (grammar === undefined) return [];
  const tree = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, grammar);
  const jsxTextRanges = [];
  const leaves = [];
  const stack = [tree];
  while (stack.length) {
    const node = stack.pop();
    const children = node.getChildren(tree);
    if (children.length) {
      for (let index = children.length - 1; index >= 0; index--) stack.push(children[index]);
      continue;
    }
    if (node.kind === ts.SyntaxKind.JsxText) {
      jsxTextRanges.push({ start: node.pos, end: node.end });
    } else {
      leaves.push(node);
    }
  }
  const inJsxText = (start, end) => jsxTextRanges.some(span => start < span.end && end > span.start);
  const seen = new Set();
  const comments = [];
  const record = range => {
    if (seen.has(range.pos) || inJsxText(range.pos, range.end)) return;
    seen.add(range.pos);
    comments.push({
      start: range.pos,
      end: range.end,
      kind: range.kind === ts.SyntaxKind.SingleLineCommentTrivia ? 'line' : 'block',
    });
  };
  for (const node of leaves) {
    const tokenStart = node.getStart(tree);
    for (const range of ts.getLeadingCommentRanges(content, node.pos) ?? []) {
      if (range.end <= tokenStart) record(range);
    }
    if (node.kind !== ts.SyntaxKind.EndOfFileToken) {
      for (const range of ts.getTrailingCommentRanges(content, node.end) ?? []) record(range);
    }
  }
  comments.sort((a, b) => a.start - b.start);
  return comments;
}

function commentLines(raw, kind) {
  if (kind === 'line') return [raw.slice(2).trim()];
  const inner = raw.slice(2, raw.endsWith('*/') ? -2 : undefined);
  return inner.split(/\r\n|[\r\n\u2028\u2029]/).map(line => line.replace(/^\s*\*?\s*/, '').trim()).filter(Boolean);
}

function warning(file, code, message, offsets, range) {
  return { code, severity: 'warning', file, offsets, range, message, suggestions: [], fix: null };
}

/** Parse inline werewolf-lint-disable-* comments from JS/TS/JSX/TSX or CSS source. */
export function parseIgnoreComments({ file, content }) {
  const starts = lineStarts(content);
  const rawComments = path.extname(file).toLowerCase() === '.css'
    ? extractCssComments(content)
    : extractJsComments(file, content);
  const directives = [];
  const diagnostics = [];
  for (const comment of rawComments) {
    const raw = content.slice(comment.start, comment.end);
    const offsets = { start: comment.start, end: comment.end };
    const range = { start: point(starts, comment.start), end: point(starts, comment.end) };
    for (const text of commentLines(raw, comment.kind)) {
      const match = DIRECTIVE_RE.exec(text);
      if (!match) continue;
      const scope = match[1];
      const rest = (match[2] ?? match[3] ?? '').trim();
      const colon = rest.indexOf(':');
      const codesText = (colon === -1 ? rest : rest.slice(0, colon)).trim();
      const reason = colon === -1 ? '' : rest.slice(colon + 1).trim();
      const rawCodes = codesText ? [...new Set(codesText.split(/[\s,]+/).filter(Boolean))] : [];
      const validCodes = [];
      const unknownCodes = [];
      for (const code of rawCodes) {
        if (KNOWN_IGNORE_CODES.has(code)) validCodes.push(code);
        else unknownCodes.push(code);
      }
      if (!reason) {
        diagnostics.push(warning(file, 'WW_IGNORE_NO_REASON', 'Ignore comment requires a reason after ":". The finding was not waived.', offsets, range));
      }
      if (!rawCodes.length) {
        diagnostics.push(warning(file, 'WW_IGNORE_UNKNOWN_CODE', 'Ignore comment must name at least one lint rule code.', offsets, range));
      } else {
        for (const code of unknownCodes) {
          diagnostics.push(warning(file, 'WW_IGNORE_UNKNOWN_CODE', `Unknown lint rule code "${code}" in ignore comment.`, offsets, range));
        }
      }
      directives.push({
        index: directives.length,
        scope,
        codes: validCodes,
        unknownCodes,
        reason,
        active: Boolean(reason) && validCodes.length > 0,
        startLine: range.start.line,
        endLine: range.end.line,
        offsets,
        range,
      });
    }
  }
  return { directives, diagnostics };
}

function matchesScope(directive, line) {
  if (directive.scope === 'file') return true;
  if (directive.scope === 'line') return line >= directive.startLine && line <= directive.endLine;
  return line === directive.endLine + 1;
}

/** Apply inline ignore directives to a file's raw diagnostics and optionally report unused ignores. */
export function applyIgnores({ file, content, diagnostics, activeRules, reportUnusedIgnores = false }) {
  const { directives, diagnostics: ignoreDiagnostics } = parseIgnoreComments({ file, content });
  const active = directives.filter(d => d.active).sort((a, b) => SCOPE_ORDER[a.scope] - SCOPE_ORDER[b.scope] || a.index - b.index);
  const used = new Set();
  const kept = [];
  for (const diagnostic of diagnostics) {
    const line = diagnostic.range?.start?.line;
    const matched = line !== undefined && active.find(directive => directive.codes.includes(diagnostic.code) && matchesScope(directive, line));
    if (matched) used.add(`${matched.index}:${diagnostic.code}`);
    else kept.push(diagnostic);
  }
  const unusedDiagnostics = [];
  if (reportUnusedIgnores) {
    for (const directive of directives) {
      if (!directive.active) continue;
      for (const code of directive.codes) {
        if (activeRules.has(code) && !used.has(`${directive.index}:${code}`)) {
          unusedDiagnostics.push(warning(file, 'WW_IGNORE_UNUSED', `Unused ignore comment for ${code}.`, directive.offsets, directive.range));
        }
      }
    }
  }
  return [...kept, ...ignoreDiagnostics, ...unusedDiagnostics];
}
