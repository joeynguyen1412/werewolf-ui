import path from 'node:path';
import ts from 'typescript';
import { createSiteCollector } from './sites.mjs';

const GRAMMARS = { '.js': ts.ScriptKind.JS, '.mjs': ts.ScriptKind.JS, '.jsx': ts.ScriptKind.JSX, '.ts': ts.ScriptKind.TS, '.tsx': ts.ScriptKind.TSX };
// Filler that never belongs in shipped copy, in any string.
const FILLER = /\blorem ipsum\b|\byour (?:text|title|headline|heading|description|content|copy|tagline) here\b|\binsert (?:text|title|copy|content) here\b/i;
// Notes to self, only in text the page shows.
const NOTE = /^\s*(?:TODO|TBD|FIXME|XXX)\b/;
// Attributes whose string values are not shown to a reader.
const HIDDEN_ATTRIBUTES = new Set(['className', 'class', 'style', 'id', 'key', 'ref', 'name', 'type', 'role', 'htmlFor', 'for', 'rel', 'target', 'method', 'action', 'autoComplete', 'inputMode', 'variant', 'size', 'data-slot']);
const LINK_ATTRIBUTES = new Set(['href', 'src']);

/**
 * WW_PLACEHOLDER: copy that was never written. Filler text anywhere in a string, a TODO or FIXME in text the page shows,
 * and a link or image that points nowhere (`href="#"`, `href=""`, `src=""`). Comments are not read.
 */
export function placeholderDiagnostics({ path: file, content }) {
  const grammar = GRAMMARS[path.extname(file).toLowerCase()];
  if (grammar === undefined || Buffer.byteLength(content, 'utf8') > 1024 * 1024) return [];
  const tree = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true, grammar);
  if (tree.parseDiagnostics?.length) return [];
  const collector = createSiteCollector(file, content);
  const flag = (node, message) => collector.diagnostic('WW_PLACEHOLDER', 'error', message, node.getStart(tree), node.end);

  function visit(node) {
    if (ts.isJsxText(node)) {
      if (FILLER.test(node.text)) flag(node, 'Placeholder copy. Write the real text, or take it from a prop the user fills in.');
      else if (NOTE.test(node.text)) flag(node, 'A note to self is shown as page text. Write the real text.');
      return;
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(tree);
      const value = node.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      if (value && ts.isStringLiteralLike(value)) {
        if (LINK_ATTRIBUTES.has(name) && (value.text === '' || (name === 'href' && value.text === '#'))) {
          flag(value, `${name}="${value.text}" points nowhere. Link to a real route or anchor, or render a button for an action.`);
        } else if (FILLER.test(value.text)) flag(value, 'Placeholder copy. Write the real text, or take it from a prop the user fills in.');
        else if (!HIDDEN_ATTRIBUTES.has(name) && NOTE.test(value.text)) flag(value, 'A note to self is shown as page text. Write the real text.');
        return;
      }
    }
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && FILLER.test(node.text)) {
      flag(node, 'Placeholder copy. Write the real text, or take it from a prop the user fills in.');
      return;
    }
    if (ts.isTemplateExpression(node)) {
      for (const part of [node.head, ...node.templateSpans.map(span => span.literal)]) {
        if (FILLER.test(part.text)) flag(part, 'Placeholder copy. Write the real text, or take it from a prop the user fills in.');
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
  return collector.result.diagnostics;
}
