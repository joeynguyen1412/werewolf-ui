import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { extractStyleSites } from '../src/lint/sites.mjs';
import { createStyleAnalyzer } from '../src/lint/index.mjs';

const extract = (content, options = {}) => extractStyleSites({ path: 'src/App.tsx', content, ...options });
const values = result => result.sites.map(site => site.value);
const original = (content, item) => content.slice(item.offsets.start, item.offsets.end);
const cleanCoverage = { staticSites: 0, dynamicSites: 0, parseFailures: 0, limitFailures: 0 };

test('style extraction excludes prose and comments but reports dynamic styling', () => {
  const content = [
    '// #fff appears in documentation',
    'const text = "#fff";',
    'export const App = () => <button className={active ? "p-4" : "p-md"} style={{ color: "#fff" }}>#fff</button>;',
    'export const Other = () => <div className={customClasses} />;',
  ].join('\n');
  const result = extract(content);
  assert.deepEqual(values(result), ['p-4', 'p-md', '#fff']);
  assert.deepEqual(result.coverage, { ...cleanCoverage, staticSites: 3, dynamicSites: 1 });
  assert.equal(result.diagnostics[0].code, 'WW_DYNAMIC');
  assert.equal(result.diagnostics[0].severity, 'warning');
  assert.equal(original(content, result.diagnostics[0]), 'customClasses');
  assert.ok(result.sites.every(site => site.range.start.line === 3));
  assert.equal(result.sites[2].property, 'color');
  assert.notDeepEqual(result.sites[0].context.branches, result.sites[1].context.branches);
});

test('import aliases recognize helper calls and syntax bindings exclude shadowed helpers', () => {
  const content = [
    'import { cn as join, cva as variants } from "./helpers";',
    'join("p-md", [enabled && "gap-sm", ["text-text-primary"]], { "bg-accent": enabled });',
    'function Other(join) { return join("p-4"); }',
    '{ const join = custom; join("gap-4"); }',
    'const prose = cn("not-style");',
    'variants("rounded-element", { variants: { size: { md: "h-element-md", lg: ["h-element-lg", "px-lg"] } },',
    'compoundVariants: [{ size: "metadata-only", class: "font-medium", className: "gap-md" }], defaultVariants: { size: "md" } });',
  ].join('\n');
  const result = extract(content);
  assert.deepEqual(values(result), ['p-md', 'gap-sm', 'text-text-primary', 'bg-accent', 'rounded-element', 'h-element-md', 'h-element-lg', 'px-lg', 'font-medium', 'gap-md']);
  assert.equal(result.coverage.dynamicSites, 0);
  assert.ok(result.sites.every(site => original(content, site) === site.value));
  assert.deepEqual(result.sites[5].context.variantPath, ['size', 'md']);
});

test('custom helper identifiers honor modules, alias bindings and runtime imports', () => {
  const content = 'import { mix as m } from "./styles"; import { mix as fake } from "./other"; import type { mix as types } from "./styles"; m("p-md"); fake("p-4"); types("gap-4");';
  assert.deepEqual(values(extract(content, { classHelpers: [{ name: 'mix', kind: 'merge', module: './styles' }] })), ['p-md']);
});

test('shadowing includes destructured parameters, catch variables, hoisted and loop bindings', () => {
  const content = 'import {cn} from "./helpers"; function f({cn}) {cn("a");} try {} catch(cn) {cn("b");} function g(){cn("c"); var cn;} for(let cn of list) {cn("d");} cn("p-md");';
  assert.deepEqual(values(extract(content)), ['p-md']);
});

test('merge objects treat keys as classes and spreads and arbitrary calls as dynamic', () => {
  const content = 'import {cn} from "./helpers"; const x = <div className={cn({"p-md gap-sm": status, [key]: true, ...extra}, unknown(), other)} style={{color: palette.text, ...style}} data-id="#fff" title="#fff" />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['p-md', 'gap-sm']);
  assert.equal(result.coverage.dynamicSites, 6);
  assert.deepEqual(result.diagnostics.map(item => original(content, item)), ['key', 'extra', 'unknown()', 'other', 'palette.text', 'style']);
});

test('class tokenization respects brackets, parentheses, quoted spaces and escaped whitespace', () => {
  const content = String.raw`const x = <div className={"[&[data-label='a b']]:p-md bg-[url('a b.svg')] text-(--color-text-primary) content-['x\\ y'] gap-sm"} />;`;
  const result = extract(content);
  assert.deepEqual(values(result), ["[&[data-label='a b']]:p-md", "bg-[url('a b.svg')]", 'text-(--color-text-primary)', String.raw`content-['x\ y']`, 'gap-sm']);
});

test('static templates and complete fragments around interpolations retain trustworthy spans', () => {
  const content = 'const x = <><div className={`p-md gap-sm`}/><div className={`p-4 ${custom} bg-${tone} text-text-primary`} /></>;';
  const result = extract(content);
  assert.deepEqual(values(result), ['p-md', 'gap-sm', 'p-4', 'text-text-primary']);
  assert.equal(result.coverage.dynamicSites, 2);
  assert.deepEqual(result.diagnostics.map(item => original(content, item)), ['custom', 'tone']);
  assert.ok(result.sites.every(site => original(content, site) === site.value));
});

test('escaped JS literals map decoded class candidates back to complete original UTF-16 spans', () => {
  const content = String.raw`const x = <div className={"\u0070-4\tgap-sm\x20bg-accent"} style={{color: "\x23fff"}} />;`;
  const result = extract(content);
  assert.deepEqual(values(result), ['p-4', 'gap-sm', 'bg-accent', '#fff']);
  assert.deepEqual(result.sites.map(site => original(content, site)), [String.raw`\u0070-4`, 'gap-sm', 'bg-accent', String.raw`\x23fff`]);
  assert.ok(result.sites.every(site => site.editOffsets !== null));
});

test('continuations, astral escapes and JSX entities never point into half a decoded character', () => {
  const content = 'const x = <div className={"p-\\\r\n4 \\u{1f43a} gap-sm"} />;\r\nconst y = <div className="p&#45;4 &unknown; gap-sm" />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['p-4', '🐺', 'gap-sm', 'p-4', '&unknown;', 'gap-sm']);
  assert.equal(original(content, result.sites[0]), 'p-\\\r\n4');
  assert.equal(original(content, result.sites[1]), '\\u{1f43a}');
  assert.equal(original(content, result.sites[3]), 'p&#45;4');
  assert.equal(result.sites[4].editOffsets, null);
});

test('CRLF and Unicode columns count original UTF-16 units', () => {
  const content = '// 🐺\r\nconst x = <div title="🐺" className="p-4 gap-sm" style={{opacity: 0.6}} />;';
  const result = extract(content);
  const offset = content.indexOf('p-4');
  assert.deepEqual(result.sites[0].offsets, { start: offset, end: offset + 3 });
  assert.deepEqual(result.sites[0].range, { start: { line: 2, column: offset - content.indexOf('const') + 1 }, end: { line: 2, column: offset - content.indexOf('const') + 4 } });
  assert.equal(original(content, result.sites[2]), '0.6');
});

test('inline style branches, literal properties and wrappers are static without executing source', () => {
  const content = 'const x = <div style={ok ? ({"background-color": "var(--color-accent)", marginTop: -4} as const) : {color: "#fff", [key]: "red"}} />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['var(--color-accent)', '-4', '#fff']);
  assert.deepEqual(result.sites.map(site => site.property), ['background-color', 'margin-top', 'color']);
  assert.equal(result.coverage.dynamicSites, 1);
});

test('CSS parses declarations and apply, excluding selector, import, comment and URL fragments', () => {
  const content = '/* #fff */\r\n@import "https://example.test/#fff";\r\n[data-id="#fff"] { background-image: url("https://example.test/#fff"); color: /*keep*/ #fff !important; @apply p-4 [&:hover]:bg-accent; }';
  const result = extract(content, { path: 'src/app.css' });
  assert.deepEqual(values(result), ['url("https://example.test/#fff")', '#fff', 'p-4', '[&:hover]:bg-accent']);
  assert.deepEqual(result.coverage, { ...cleanCoverage, staticSites: 3 });
  assert.ok(result.sites.every(site => original(content, site) === site.value));
  assert.equal(result.sites[1].context.selector, '[data-id="#fff"]');
  assert.equal(result.sites[1].context.important, true);
});

test('nested CSS at-rules and comments retain raw spans and selector context', () => {
  const content = '@media (width > 40rem) { .🐺 { --custom: #fff; color: var(/* note */ --color-text-primary); @apply p-md /* note */ gap-sm; } }';
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), ['#fff', 'var( --color-text-primary)', 'p-md', 'gap-sm']);
  assert.equal(original(content, result.sites[1]), 'var(/* note */ --color-text-primary)');
  assert.equal(result.sites[1].editOffsets, null);
  assert.deepEqual(result.sites[0].context.atRules, ['@media (width > 40rem)']);
});

for (const [path, content] of [['app.tsx', 'const x = <div className="p-md"'], ['app.css', '.x { color: "unterminated; }'], ['app.ts', 'const x: = 1;']]) {
  test(`malformed ${path} reports an error with original parser location`, () => {
    const result = extract(content, { path });
    assert.deepEqual(result.sites, []);
    assert.equal(result.coverage.parseFailures, 1);
    assert.ok(result.diagnostics.length > 0);
    assert.ok(result.diagnostics.every(item => item.code === 'WW_PARSE' && item.severity === 'error' && item.range.start.line >= 1));
    assert.ok(result.diagnostics.every(item => item.offsets.end <= content.length));
  });
}

for (const path of ['app.js', 'app.jsx', 'app.ts', 'app.tsx', 'app.mjs']) {
  test(`extension ${path} selects its source grammar`, () => {
    const content = /x$/.test(path) ? 'const x = <div className="p-md" />;' : 'import {cn} from "./helpers"; cn("p-md");';
    assert.deepEqual(values(extract(content, { path })), ['p-md']);
  });
}

test('analyzers bind supplied data versions and helper configuration without shared mutable state', () => {
  const helpers = [{ name: 'join', kind: 'merge' }];
  const first = createStyleAnalyzer({ dataVersion: 'first', classHelpers: helpers });
  helpers[0].name = 'changed';
  const second = createStyleAnalyzer({ dataVersion: 'second' });
  const file = { path: 'x.mjs', content: 'import {join,cn} from "./helpers"; join("p-md"); cn("gap-sm");' };
  assert.equal(first.extractStyleSites(file).dataVersion, 'first');
  assert.deepEqual(values(first.extractStyleSites(file)), ['p-md']);
  assert.equal(second.extractStyleSites(file).dataVersion, 'second');
  assert.deepEqual(values(second.extractStyleSites(file)), ['gap-sm']);
  assert.throws(() => createStyleAnalyzer({ dataVersion: '' }), { code: 'WW_ARGUMENT' });
});

test('oversized supplied source returns explicit limit coverage before parsing', () => {
  const result = extract('🐺'.repeat(262145));
  assert.deepEqual(result.coverage, { ...cleanCoverage, limitFailures: 1 });
  assert.equal(result.diagnostics[0].code, 'WW_LIMIT');
  assert.equal(result.diagnostics[0].severity, 'error');
});

test('interpolations inside arbitrary values never turn suffix fragments into complete classes', () => {
  const content = 'const x = <div className={`bg-[${tone} p-4] [&[data-x="${label} gap-4"]]:p-md gap-sm`} />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['gap-sm']);
  assert.equal(result.coverage.dynamicSites, 2);
});

test('configured default and namespace imports retain alias and shadowing identity', () => {
  const content = 'import join from "./merge"; import * as styles from "./helpers"; join("p-md"); styles.cn("gap-sm"); function f(styles) {styles.cn("p-4");}';
  const result = extract(content, { classHelpers: [{ name: 'default', module: './merge', kind: 'merge' }, { name: 'cn', module: './helpers', kind: 'merge' }] });
  assert.deepEqual(values(result), ['p-md', 'gap-sm']);
});

test('JSX attribute spreads disclose unresolved styles instead of clean coverage', () => {
  const content = 'const x = <div className="p-md" {...props} />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['p-md']);
  assert.equal(result.coverage.dynamicSites, 1);
  assert.equal(original(content, result.diagnostics[0]), 'props');
});

test('style property shorthands and computed keys locate the unresolved value or key', () => {
  const content = 'const x = <div style={{color, [key]: "#fff"}} />;';
  const result = extract(content);
  assert.deepEqual(result.diagnostics.map(item => original(content, item)), ['color', 'key']);
});

test('file grammar rejects type syntax in plain JavaScript', () => {
  const result = extract('const x: string = "p-md";', { path: 'app.js' });
  assert.equal(result.coverage.parseFailures, 1);
  assert.equal(result.diagnostics[0].code, 'WW_PARSE');
});

test('parser capacity failures return explicit coverage diagnostics', () => {
  const result = extract('const x = ' + '['.repeat(6000) + '1' + ']'.repeat(6000));
  assert.equal(result.coverage.limitFailures, 1);
  assert.equal(result.diagnostics[0].code, 'WW_LIMIT');
});

test('CSS BOM, CRLF, declaration comments, custom property and apply important keep original ranges', () => {
  const content = '\ufeff/*🐺*/\r\n.x { --Color: #fff; color: v/**/ar(--color-text-primary); @apply p-md !important; }';
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), ['#fff', 'v ar(--color-text-primary)', 'p-md']);
  assert.equal(original(content, result.sites[0]), '#fff');
  assert.equal(original(content, result.sites[1]), 'v/**/ar(--color-text-primary)');
  assert.equal(result.sites[1].editOffsets, null);
  assert.equal(result.sites[0].property, '--Color');
  assert.ok(result.sites.every(site => site.range.start.line === 2));
  assert.equal(result.sites[2].context.important, true);
});

test('CSS escape terminator whitespace stays inside a decoded candidate and property', () => {
  const content = String.raw`.x { c\6f lor: \23 fff; @apply \70 -4 gap-sm; }`;
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), ['#fff', 'p-4', 'gap-sm']);
  assert.equal(result.sites[0].property, 'color');
  assert.deepEqual(result.sites.map(site => original(content, site)), [String.raw`\23 fff`, String.raw`\70 -4`, 'gap-sm']);
});

test('CSS parse failure with BOM and CRLF points into original source', () => {
  const content = '\ufeff/*🐺*/\r\n.x { color: "unterminated; }';
  const result = extract(content, { path: 'app.css' });
  assert.equal(result.coverage.parseFailures, 1);
  assert.equal(result.diagnostics[0].offsets.start, content.indexOf('"'));
  assert.equal(result.diagnostics[0].range.start.line, 2);
});

test('CSS parse failure on the BOM line counts the original BOM column', () => {
  const content = '\ufeff.x { color: "unterminated; }';
  const result = extract(content, { path: 'app.css' });
  assert.equal(result.coverage.parseFailures, 1);
  assert.equal(result.diagnostics[0].offsets.start, content.indexOf('"'));
  assert.equal(result.diagnostics[0].range.start.column, content.indexOf('"') + 1);
});

test('unsupported source and helper options fail explicitly', () => {
  assert.throws(() => extract('', { path: 'x.html' }), { code: 'WW_ARGUMENT' });
  assert.throws(() => extract('', { classHelpers: ['cn'] }), { code: 'WW_ARGUMENT' });
});

test('source with imports, calls and getters is parsed without resolving or evaluating consumer code', () => {
  const content = 'import { cn } from "/does-not-exist/helpers.mjs"; throw new Error("never execute"); const x = <div className={cn("p-md", (()=>{throw 1})())} style={{get color(){throw 1}}} />;';
  const result = extract(content);
  assert.deepEqual(values(result), ['p-md']);
  assert.equal(result.coverage.dynamicSites, 2);
  assert.equal(result.coverage.parseFailures, 0);
});

test('registry and docs source corpus has no parser failures and preserves exact ordinary spans', async () => {
  const roots = ['registry/werewolf/', 'apps/docs/app/', 'apps/docs/components/'];
  let sites = 0;
  async function visit(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
      if (entry.isDirectory()) { await visit(url); continue; }
      if (!/\.(?:tsx?|jsx?|mjs|css)$/.test(entry.name)) continue;
      const content = await fs.readFile(url, 'utf8');
      const result = extract(content, { path: url.pathname });
      assert.equal(result.coverage.parseFailures, 0, url.pathname);
      assert.equal(result.coverage.limitFailures, 0, url.pathname);
      for (const site of result.sites) {
        const raw = original(content, site);
        assert.ok(raw.length > 0, url.pathname);
        if (!/[\\&]/.test(raw) && !raw.includes('/*')) assert.equal(raw, site.value, url.pathname);
        assert.ok(site.offsets.start >= 0 && site.offsets.end <= content.length, url.pathname);
      }
      assert.equal(result.diagnostics.length, result.coverage.dynamicSites, url.pathname);
      sites += result.sites.length;
    }
  }
  for (const root of roots) await visit(new URL('../../../' + root, import.meta.url));
  assert.ok(sites > 0);
});

test('conditional variant configs and maps traverse both static branches with distinct contexts', () => {
  const content = 'import {cva} from "./helpers"; cva("base", flag ? {variants: {size: other ? {md:"p-md"} : {lg:"p-lg"}}} : {variants:{size:{sm:"p-sm"}},compoundVariants: other ? [{class:"gap-sm"}] : [{className:"gap-lg"}]});';
  const result = extract(content);
  assert.deepEqual(values(result), ['base', 'p-md', 'p-lg', 'p-sm', 'gap-sm', 'gap-lg']);
  assert.equal(result.coverage.dynamicSites, 0);
  assert.notDeepEqual(result.sites[1].context.branches, result.sites[2].context.branches);
});

test('unknown JSX entities cannot resolve through object prototype properties', () => {
  const result = extract('const x = <div className="&constructor; &toString; p-md" />;');
  assert.deepEqual(values(result), ['&constructor;', '&toString;', 'p-md']);
  assert.equal(result.sites[0].editOffsets, null);
  assert.equal(result.sites[1].editOffsets, null);
  assert.equal(result.coverage.dynamicSites, 2);
  assert.ok(result.diagnostics.every(item => item.code === 'WW_DYNAMIC'));
  assert.equal(result.sites[0].context.unresolved, true);
});

test('CSS property normalization cannot shift value offsets into the colon', () => {
  const content = '.x { _color:#fff; *color: #fff; }';
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), ['#fff', '#fff']);
  assert.ok(result.sites.every(site => original(content, site) === '#fff'));
});

test('unquoted CSS URLs preserve comment-looking path bytes', () => {
  const value = 'url(https://example.test/*path*/#fff)';
  const content = '.x { background-image: ' + value + '; color: #fff; }';
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), [value, '#fff']);
  assert.equal(original(content, result.sites[0]), value);
});

test('CSS comments separate adjacent identifiers and apply candidates', () => {
  const content = '.x { @apply p-md/**/gap-sm; color: v/**/ar(--color-text-primary); }';
  const result = extract(content, { path: 'app.css' });
  assert.deepEqual(values(result), ['p-md', 'gap-sm', 'v ar(--color-text-primary)']);
  assert.equal(original(content, result.sites[2]), 'v/**/ar(--color-text-primary)');
  assert.equal(result.sites[2].editOffsets, null);
});
