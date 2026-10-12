import postcss from 'postcss';
import { sourceMapping, decodeCssMapping } from './sites.mjs';

function cssContext(node) {
  const atRules = [];
  let selector;
  let parent = node.parent;
  while (parent) {
    if (parent.type === 'rule' && selector === undefined) selector = parent.selector;
    if (parent.type === 'atrule') atRules.unshift(`@${parent.name}${parent.params ? ' ' + parent.params : ''}`);
    parent = parent.parent;
  }
  return { source: node.type === 'decl' ? 'css' : 'apply', siteId: node.parent?.source?.start?.offset ?? 0, selector, atRules, important: Boolean(node.important) };
}

function uncommentedMapping(raw, start) {
  const mapping = sourceMapping(raw, start);
  let quote;
  let value = '';
  const spans = [];
  let comments = false;
  let url = false;
  for (let index = 0; index < raw.length; index++) {
    const char = raw[index];
    if (!quote && /^url\(/i.test(raw.slice(index, index + 4)) && !/[\w-]/.test(raw[index - 1] ?? '')) url = true;
    if (!quote && !url && raw.startsWith('/*', index)) {
      const end = raw.indexOf('*/', index + 2);
      comments = true;
      if (/[\w-]/.test(raw[index - 1] ?? '') && /[\w-]/.test(raw[end + 2] ?? '')) {
        value += ' ';
        spans.push({ start: start + index, end: start + end + 2, editable: false });
      }
      index = end + 1;
      continue;
    }
    value += char;
    spans.push(mapping.spans[index]);
    if (char === '\\' && index + 1 < raw.length) {
      value += raw[++index];
      spans.push(mapping.spans[index]);
    } else if (quote) { if (char === quote) quote = undefined; }
    else if (char === '"' || char === "'") quote = char;
    else if (char === ')') url = false;
  }
  if (comments) for (const span of spans) span.editable = false;
  return decodeCssMapping({ value, spans });
}

function declarationMapping(node, content, bom) {
  const raw = node.raws.value?.raw ?? node.value;
  const begin = bom + node.source.start.offset;
  const prefix = /[_*]/.test(content[begin]) && content[begin] !== node.prop[0] ? 1 : 0;
  const start = begin + prefix + node.prop.length + node.raws.between.length;
  if (content.slice(start, start + raw.length) === raw) return uncommentedMapping(raw, start);
  const end = bom + node.source.end.offset;
  return { value: node.value, spans: Array.from({ length: node.value.length }, () => ({ start: begin, end, editable: false })) };
}

function errorOffset(content, line, column) {
  const lines = content.split('\n');
  const bom = line === 1 && content.startsWith('\uFEFF') ? 1 : 0;
  return lines.slice(0, line - 1).reduce((total, text) => total + text.length + 1, 0) + column - 1 + bom;
}

export function extractCss({ file, content, collector }) {
  let tree;
  try { tree = postcss.parse(content, { from: file }); }
  catch (error) {
    if (error.name !== 'CssSyntaxError') throw error;
    collector.result.coverage.parseFailures++;
    const start = errorOffset(content, error.line ?? 1, error.column ?? 1);
    const end = error.endLine ? errorOffset(content, error.endLine, error.endColumn) : start;
    collector.diagnostic('WW_PARSE', 'error', `Cannot parse CSS: ${error.reason}.`, start, end);
    return;
  }
  const bom = content.startsWith('\uFEFF') ? 1 : 0;
  tree.walk(node => {
    if (node.type === 'decl') {
      collector.add('declaration', declarationMapping(node, content, bom), cssContext(node), decodeCssMapping(sourceMapping(node.prop, 0)).value);
    } else if (node.type === 'atrule' && node.name.toLowerCase() === 'apply') {
      const raw = node.raws.params?.raw ?? node.params;
      const start = bom + node.source.start.offset + node.name.length + 1 + (node.raws.afterName ?? '').length;
      const mapping = uncommentedMapping(raw, start);
      const important = /\s+!important\s*$/.exec(mapping.value);
      collector.add('class', mapping, { ...cssContext(node), important: Boolean(important) }, undefined, { end: important?.index ?? mapping.value.length });
    }
  });
}
