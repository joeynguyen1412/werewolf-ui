#!/usr/bin/env node
// Writes registry/werewolf/vue/lib/chart from the React chart drawing code in registry/werewolf/lib/chart, so both
// frameworks draw from one source. JSX becomes createElement calls from ./h, React types become Vue types, and every
// other byte is kept. --check fails when a written file is out of date.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const FROM = 'registry/werewolf/lib/chart';
const TO = 'registry/werewolf/vue/lib/chart';
const HEADER = '// Written by packages/vue/scripts/chart-lib.mjs from registry/werewolf/lib/chart. Edit the React file, then run it.\n';

/** React's JSX text rule: lines are trimmed where they meet a line break, blank lines go, the rest join with a space. */
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  const kept = [];
  lines.forEach((line, index) => {
    let text = line;
    if (index > 0) text = text.replace(/^[ \t]+/, '');
    if (index < lines.length - 1) text = text.replace(/[ \t]+$/, '');
    if (text) kept.push(text);
  });
  return kept.join(' ');
}

const isJsx = (node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node);

const WIDTH = 120;

function convertJsx(source, tree) {
  const lineIndent = (position) => {
    const lineStart = source.lastIndexOf('\n', position - 1) + 1;
    return /^[ \t]*/.exec(source.slice(lineStart))[0];
  };
  // Source text of a node with every JSX expression inside it rewritten.
  function text(node) {
    if (isJsx(node)) return element(node, lineIndent(node.getStart(tree)));
    const start = node === tree ? 0 : node.getStart(tree);
    const edits = [];
    const visit = (child) => {
      if (isJsx(child)) edits.push({ start: child.getStart(tree), end: child.end, text: element(child, lineIndent(child.getStart(tree))) });
      else ts.forEachChild(child, visit);
    };
    ts.forEachChild(node, visit);
    let out = source.slice(start, node.end);
    for (const edit of edits.sort((a, b) => b.start - a.start)) out = out.slice(0, edit.start - start) + edit.text + out.slice(edit.end - start);
    return out;
  }
  function tag(name) {
    const raw = name.getText(tree);
    return /^[a-z]/.test(raw) && !raw.includes('.') ? JSON.stringify(raw) : raw;
  }
  function props(attributes, indent) {
    const parts = attributes.properties.map((attribute) => {
      if (ts.isJsxSpreadAttribute(attribute)) return `...${text(attribute.expression)}`;
      const name = attribute.name.getText(tree);
      const key = /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
      const init = attribute.initializer;
      const value = !init ? 'true' : ts.isStringLiteral(init) ? JSON.stringify(init.text) : init.expression ? text(init.expression) : 'undefined';
      return key === value ? key : `${key}: ${value}`;
    });
    if (!parts.length) return 'null';
    const flat = `{ ${parts.join(', ')} }`;
    if (indent.length + flat.length <= WIDTH && !flat.includes('\n')) return flat;
    return `{\n${parts.map((part) => `${indent}  ${part}`).join(',\n')}\n${indent}}`;
  }
  function children(list, indent) {
    const out = [];
    for (const child of list) {
      if (ts.isJsxText(child)) {
        const value = jsxText(child.text);
        if (value) out.push(JSON.stringify(value));
      } else if (ts.isJsxExpression(child)) {
        if (child.expression) out.push(text(child.expression));
      } else out.push(element(child, indent));
    }
    return out;
  }
  // createElement(type, props, ...children) on one line when it fits, otherwise one argument a line.
  function call(args, indent) {
    const flat = `createElement(${args(indent + '  ').join(', ')})`;
    if (indent.length + flat.length <= WIDTH && !flat.includes('\n')) return flat;
    return `createElement(\n${args(indent + '  ').map((arg) => `${indent}  ${arg}`).join(',\n')}\n${indent})`;
  }
  function element(node, indent) {
    if (ts.isJsxFragment(node)) return call((inner) => ['Fragment', 'null', ...children(node.children, inner)], indent);
    if (ts.isJsxSelfClosingElement(node)) return call((inner) => [tag(node.tagName), props(node.attributes, inner)], indent);
    const open = node.openingElement;
    return call((inner) => [tag(open.tagName), props(open.attributes, inner), ...children(node.children, inner)], indent);
  }
  return text(tree);
}

function replaceOnce(source, from, to, file) {
  if (!source.includes(from)) throw new Error(`${file}: expected to find ${JSON.stringify(from)}. Update packages/vue/scripts/chart-lib.mjs.`);
  return source.replace(from, to);
}

export function buildChartLib(root = ROOT) {
  const files = {};
  for (const name of fs.readdirSync(path.join(root, FROM)).sort()) {
    const file = `${FROM}/${name}`;
    let source = fs.readFileSync(path.join(root, file), 'utf8');
    const jsx = name.endsWith('.tsx');
    if (jsx) {
      const tree = ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      source = convertJsx(source, tree);
      // The JSX parts call createElement now; add it to the file's imports.
      source = `import { createElement${source.includes('createElement(Fragment') ? ', Fragment' : ''} } from "./h"\n${source}`;
    }
    source = source
      .replace(/import \{ createElement(, Fragment)? \} from "react"/, (_, fragment) => `import { createElement${fragment ?? ''} } from "./h"`)
      .replaceAll('@/registry/werewolf/lib/chart/', '@/registry/werewolf/vue/lib/chart/');
    source = source.replace(/import type \{([^}]*)\} from "react"\n/g, (_, names) => {
      const list = names.split(',').map((n) => n.trim()).filter(Boolean);
      const vue = list.filter((n) => n !== 'PointerEvent').map((n) => (n === 'ReactNode' ? 'VNodeChild' : n));
      const lines = [];
      if (list.includes('PointerEvent')) lines.push('import type { PointerEvent } from "./h"\n');
      if (vue.length) lines.push(`import type { ${vue.join(', ')} } from "vue"\n`);
      return lines.join('');
    });
    source = source.replace(/\bReactNode\b/g, 'VNodeChild');
    if (name === 'types.ts') {
      source = replaceOnce(source, 'import type { ComponentProps, VNodeChild } from "vue"', 'import type { VNodeChild } from "vue"', file);
      // A Vue component takes native attributes as fallthrough attributes. The chart props keep aria-describedby only,
      // since the chart joins it with the ids of its own description.
      source = replaceOnce(source, 'Omit<ComponentProps<"figure">, "children" | "onChange"> & {', '{ "aria-describedby"?: string;', file);
    }
    if (/\breact\b/.test(source.replace(/\/\/.*$/gm, ''))) throw new Error(`${file} still mentions react after conversion.`);
    files[`${TO}/${name.replace(/\.tsx$/, '.ts')}`] = HEADER + source;
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const files = buildChartLib();
  const stale = [];
  for (const [file, content] of Object.entries(files)) {
    const target = path.join(ROOT, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (current === content) continue;
    if (check) stale.push(file);
    else fs.writeFileSync(target, content);
  }
  const written = new Set([...Object.keys(files), `${TO}/h.ts`]);
  for (const name of fs.readdirSync(path.join(ROOT, TO))) {
    const file = `${TO}/${name}`;
    if (written.has(file)) continue;
    if (check) stale.push(file);
    else fs.rmSync(path.join(ROOT, file));
  }
  if (stale.length) {
    console.error(`Out of date: ${stale.join(', ')}. Run node packages/vue/scripts/chart-lib.mjs.`);
    process.exit(1);
  }
  if (!check) console.log(`Wrote ${Object.keys(files).length} files to ${TO}`);
}
