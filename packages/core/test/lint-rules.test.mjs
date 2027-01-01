import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { createCore } from '../src/index.mjs';

const dataUrl = new URL('../data/manifest.json', import.meta.url);
test('lint catches forbidden spacing without rejecting valid numeric geometry', async () => {
  const core = await createCore({ dataUrl });
  const result = await core.lint({ files: [{ path: 'src/App.tsx', content: 'export const App = () => <div className="p-4 size-4 w-64 max-w-md p-0 checkout-card text-text-primary" />;' }], options: {} });
  assert.deepEqual(result.diagnostics.map(diagnostic => diagnostic.code), ['WW_SPACING']);
  assert.equal(result.coverage.parseFailures, 0);
  const valid = await core.lint({ files: [{ path: 'src/Valid.tsx', content: 'export const App = () => <div className="p-md text-text-primary bg-background-surface" />;' }], options: {} });
  assert.deepEqual(valid.diagnostics, []);
});

const core = await createCore({ dataUrl });
const jsx = classes => `export const App = () => <div className="${classes}" />;`;
const run = (content, path = 'src/App.tsx', options = {}) => core.lint({ files: [{ path, content }], options });
const cases = [
  ['WW_COLOR_LITERAL', '.x { color: rebeccapurple; }', 'x.css'],
  ['WW_COLOR_LITERAL', jsx('bg-[#fff]')],
  ['WW_COLOR_LITERAL', '.x { background: linear-gradient(red, rgb(1 2 3)); }', 'x.css'],
  ['WW_TOKEN_UNKNOWN', jsx('text-text-primry')],
  ['WW_TOKEN_UNKNOWN', '.x { color: var(--color-text-primry); }', 'x.css'],
  ['WW_TOKEN_PROPERTY', jsx('bg-text-primary')],
  ['WW_TOKEN_PROPERTY', '.x { padding: var(--color-text-primary); }', 'x.css'],
  ['WW_TOKEN_PROPERTY', jsx('text-background-page')],
  ['WW_CLASS_REMOVED', jsx('bg-red-500')],
  ['WW_CLASS_REMOVED', jsx('text-white')],
  ['WW_CLASS_REMOVED', jsx('rounded-lg')],
  ['WW_CLASS_REMOVED', jsx('font-bold')],
  ['WW_CLASS_REMOVED', jsx('shadow-md')],
  ['WW_SPACING', jsx('-mt-2')],
  ['WW_SPACING', jsx('gap-x-[6px]')],
  ['WW_SPACING', '.x { padding: 16px; }', 'x.css'],
  ['WW_OPACITY', jsx('opacity-60')],
  ['WW_OPACITY', jsx('bg-accent/50')],
  ['WW_OPACITY', '.x { opacity: .5; }', 'x.css'],
  ['WW_DARK_VARIANT', jsx('dark:hover:bg-accent')],
  ['WW_SIZE', jsx('h-element-xs')],
  ['WW_SIZE', jsx('md:h-element-lg')],
  ['WW_SOLID_PAIR', jsx('bg-accent text-text-primary')],
  ['WW_SOLID_PAIR', jsx('bg-danger text-icon-primary')],
  ['WW_VIEWPORT_HEIGHT', jsx('h-screen')],
  ['WW_VIEWPORT_HEIGHT', jsx('md:min-h-screen')],
  ['WW_VIEWPORT_HEIGHT', jsx('h-[100vh]')],
  ['WW_VIEWPORT_HEIGHT', jsx('min-h-[calc(100vh-4rem)]')],
  ['WW_VIEWPORT_HEIGHT', '.x { min-height: 100vh; }', 'x.css'],
  ['WW_VIEWPORT_HEIGHT', 'export const App = () => <div style={{ height: "100vh" }} />;'],
  ['WW_PLACEHOLDER', 'export const App = () => <p>Lorem ipsum dolor sit amet</p>;'],
  ['WW_PLACEHOLDER', 'export const App = () => <h1>Your headline here</h1>;'],
  ['WW_PLACEHOLDER', 'export const App = () => <p>TODO: write the pitch</p>;'],
  ['WW_PLACEHOLDER', 'export const App = () => <img alt="FIXME" src="/a.png" />;'],
  ['WW_PLACEHOLDER', 'export const App = () => <a href="#">Docs</a>;'],
  ['WW_PLACEHOLDER', 'export const App = () => <a href={""}>Docs</a>;'],
  ['WW_PLACEHOLDER', 'export const App = () => <img alt="Team" src="" />;'],
  ['WW_PLACEHOLDER', 'export const rows = [{ name: "Acme", note: "Lorem ipsum" }];', 'src/data.ts'],
  ['WW_TRANSITION', jsx('transition-colors')],
  ['WW_TRANSITION', jsx('hover:transition-all')],
  ['WW_TRANSITION', jsx('transition-[outline-color]')],
  ['WW_TRANSITION', jsx('md:transition-[color,outline-color]')],
  ['WW_TRANSITION', '.x { transition: all 150ms; }', 'x.css'],
  ['WW_TRANSITION', '.x { transition-property: colors; }', 'x.css'],
  ['WW_TRANSITION', 'export const App = () => <div style={{ transition: "all" }} />;'],
  ['WW_Z_INDEX', jsx('z-50')],
  ['WW_Z_INDEX', jsx('data-[state=open]:z-40')],
  ['WW_Z_INDEX', jsx('z-[60]')],
  ['WW_Z_INDEX', jsx('z-(--layer)')],
  ['WW_Z_INDEX', jsx('z-[calc(var(--z-index-sticky)+1)]')],
  ['WW_Z_INDEX', jsx('-z-10')],
  ['WW_Z_INDEX', jsx('-z-1')],
  ['WW_Z_INDEX', '.x { z-index: 40; }', 'x.css'],
  ['WW_Z_INDEX', '.x { z-index: calc(var(--z-index-sticky) + 1); }', 'x.css'],
  ['WW_Z_INDEX', 'export const App = () => <div style={{ zIndex: 50 }} />;'],
  ['WW_Z_INDEX', 'export const App = () => <div style={{ zIndex: -1 }} />;'],
];
for (const [code, content, path] of cases) test(`${code}: ${content}`, async () => {
  const result = await run(content, path);
  assert.ok(result.diagnostics.some(d => d.code === code), JSON.stringify(result));
  for (const d of result.diagnostics) {
    assert.equal(d.file, path ?? 'src/App.tsx');
    assert.ok(d.range.start.line >= 1);
    assert.ok(d.offsets.end >= d.offsets.start);
    assert.ok(d.suggestions.length <= 3);
  }
});
const valid = [
  jsx('text-sm text-sm/6 text-body/5 text-input size-4 w-64 max-w-md md:grid-cols-2'),
  jsx('p-0 gap-0 -mt-0 p-md px-lg space-y-xs opacity-pending opacity-disabled opacity-subtle opacity-0 starting:opacity-0 opacity-100'),
  jsx('bg-accent text-text-on-accent [&_svg]:text-icon-on-accent bg-background-surface checkout-card'),
  jsx('bg-danger text-icon-on-danger'),
  jsx('border-transparent bg-transparent fill-current stroke-current fill-none'),
  '.x { border: 1px solid transparent; fill: currentColor; stroke: none; color: inherit; padding: 0; opacity: 1; width: 16px; --app-color: red; background-image: url(icon.svg#fff); }',
  '.x { color: var(--app-text); padding: var(--spacing-md); font-size: var(--font-size-md); border-color: var(--color-border); }',
  'const text = "#fff dark:bg-red-500"; export const App = () => <a href="#fff">#fff</a>;',
  jsx('h-dvh min-h-dvh max-h-svh h-[calc(100dvh-var(--spacing-lg))] min-h-[50dvh]'),
  jsx('z-base z-sticky z-overlay z-popover z-toast z-tooltip focus-visible:z-tooltip after:-z-1 hover:after:-z-1 z-(--z-index-toast) hover:z-(--z-index-overlay) transition transition-control hover:transition-opacity transition-[color] motion-safe:transition-[translate,opacity] transition-[grid-template-rows]'),
  '.x { z-index: var(--z-index-sticky); z-index: auto; transition-property: color, background-color; transition: opacity var(--duration-fast); }',
  'export const App = () => <div style={{ zIndex: "var(--z-index-overlay)", transitionProperty: "opacity" }} />;',
  '.x { min-height: 100dvh; height: 100svh; }',
  '// TODO: wire the API\nexport const App = () => <a href="#pricing" title="Pricing">Pricing <span>{/* FIXME later */}</span></a>;',
  'const kind = "TODO"; export const App = ({ todo }) => <Badge variant="TODO" data-state={kind}>Tasks to do</Badge>;',
];
for (const content of valid) test(`permitted: ${content}`, async () => {
  assert.deepEqual((await run(content, content.startsWith('.x') ? 'x.css' : 'x.tsx')).diagnostics, []);
});
test('solid pairing honors mutually exclusive branches, variants and descendant selectors', async () => {
  for (const content of [
    'export const App = () => <div className={active ? "bg-accent text-text-on-accent" : "bg-background-surface text-text-primary"} />;',
    'import { cva } from "class-variance-authority"; const styles = cva("", { variants: { look: { primary: "bg-accent text-text-on-accent", neutral: "bg-background-surface text-text-primary" } } });',
    jsx('bg-accent text-text-on-accent [&_.label]:text-text-primary'),
    jsx('hover:bg-accent focus:text-text-primary'),
  ]) assert.deepEqual((await run(content)).diagnostics, []);
});
test('solid pairing has an exact unique repair; color distance alone does not', async () => {
  const content = jsx('bg-accent text-text-primary');
  const [d] = (await run(content)).diagnostics;
  assert.equal(d.code, 'WW_SOLID_PAIR');
  assert.equal(content.slice(d.fix.start, d.fix.end), 'text-text-primary');
  assert.equal(d.fix.replacement, 'text-text-on-accent');
  const [literal] = (await run('.x { color: #fff; }', 'x.css')).diagnostics;
  assert.equal(literal.code, 'WW_COLOR_LITERAL');
  assert.equal(literal.fix, null);
});
test('typo repair uses compatible public metadata and preserves original UTF-16 spans', async () => {
  const content = 'const emoji = "🐺";\r\nexport const App = () => <div className={"text-text-primry"} />;';
  const [d] = (await run(content)).diagnostics;
  assert.equal(d.code, 'WW_TOKEN_UNKNOWN');
  assert.equal(content.slice(d.offsets.start, d.offsets.end), 'text-text-primry');
  assert.equal(content.slice(d.fix.start, d.fix.end), 'text-text-primry');
  assert.equal(d.fix.replacement, 'text-text-primary');
});
test('uncertain mappings omit fixes and unsupported entities remain unresolved', async () => {
  const result = await run(jsx('text-text-&unknown;'));
  assert.ok(result.diagnostics.some(d => d.code === 'WW_DYNAMIC'));
  assert.ok(!result.diagnostics.some(d => d.code === 'WW_TOKEN_UNKNOWN'));
  const css = await run('.x { color: var(--color-text-/* comment */primry); }', 'x.css');
  assert.equal(css.diagnostics[0].fix, null);
});
test('results are deterministic, bounded, versioned and disclose parser/dynamic coverage', async () => {
  const files = [{ path: 'z.tsx', content: jsx('p-4 opacity-60') }, { path: 'a.tsx', content: 'export const App = () => <div className={classes} />;' }];
  const first = await core.lint({ files });
  assert.deepEqual(first, await core.lint({ files: [...files].reverse() }));
  assert.equal(first.schemaVersion, 1);
  assert.equal(first.dataVersion, core.dataVersion);
  assert.equal(first.coverage.dynamicSites, 1);
  const bounded = await core.lint({ files, options: { maxDiagnostics: 2 } });
  assert.equal(bounded.diagnostics.length, 2);
  assert.ok(bounded.diagnostics.some(d => d.code === 'WW_TRUNCATED'));
  const malformed = await run('export const App = () => <div');
  assert.equal(malformed.coverage.parseFailures, 1);
  assert.ok(malformed.diagnostics.some(d => d.code === 'WW_PARSE'));
});

test('generated spacing steps and structural dimensional arithmetic remain valid', async () => {
  const content = jsx('p-2xl gap-3xl py-4xl w-[calc(100%-2*var(--spacing-lg))] h-[calc(var(--size-element-md)/2+2*var(--border-width))]');
  assert.deepEqual((await run(content)).diagnostics, []);
});
test('spacing fixes preserve negative signs and important markers, and are exact matches only', async () => {
  for (const [value, replacement] of [['p-[16px]', 'p-lg'], ['-mt-[8px]', '-mt-sm'], ['hover:!p-[16px]', 'hover:!p-lg'], ['p-[16px]!', 'p-lg!']]) {
    const [d] = (await run(jsx(value))).diagnostics;
    assert.equal(d.fix?.replacement, replacement);
  }
  assert.equal((await run(jsx('p-[13px]'))).diagnostics[0].fix, null);
});
test('raw colors in variable fallbacks and alpha functions are checked, quoted content and URLs are excluded', async () => {
  assert.ok((await run('.x { color: var(--app-color, #fff); }', 'x.css')).diagnostics.some(d => d.code === 'WW_COLOR_LITERAL'));
  assert.ok((await run('.x { color: rgb(10 20 30 / .4); }', 'x.css')).diagnostics.some(d => d.code === 'WW_OPACITY'));
  assert.deepEqual((await run('.x { background-image: url("red.svg#fff"); content: "red"; }', 'x.css')).diagnostics, []);
});
test('responsive numeric control heights and token shorthand sizes are rejected only in controls', async () => {
  assert.ok((await run('export const App = () => <button className="md:h-10" />;')).diagnostics.some(d => d.code === 'WW_SIZE'));
  assert.deepEqual((await run(jsx('md:h-64 h-[1lh] w-8'))).diagnostics, []);
  assert.ok((await run(jsx('h-sm'))).diagnostics.some(d => d.code === 'WW_SIZE'));
});
test('role opacity on text differs from pending region and fade endpoints', async () => {
  assert.ok((await run('export const App = () => <p className="opacity-disabled text-text-primary">Text</p>;')).diagnostics.some(d => d.code === 'WW_OPACITY'));
  assert.deepEqual((await run('export const App = () => <section className="opacity-pending"><p>Text</p></section>;')).diagnostics, []);
});
test('unknown public families are checked while private variables stay untouched', async () => {
  for (const name of ['font-size-mm', 'radius-card', 'spacing-xx', 'duration-faster', 'opacity-faint', 'size-element-xs']) {
    assert.ok((await run(`.x { width: var(--${name}); }`, 'x.css')).diagnostics.some(d => d.code === 'WW_TOKEN_UNKNOWN'));
  }
  assert.deepEqual((await run('.x { color: var(--private-color); width: var(--checkout-width); }', 'x.css')).diagnostics, []);
});
test('rule selection retains extraction failures and enforces file/diagnostic bounds', async () => {
  const selected = await run(jsx('p-4 opacity-60'), undefined, { rules: ['WW_OPACITY'] });
  assert.deepEqual(selected.diagnostics.map(d => d.code), ['WW_OPACITY']);
  const big = await run(' '.repeat(1024 * 1024 + 1));
  assert.equal(big.coverage.limitFailures, 1);
  assert.equal(big.diagnostics[0].code, 'WW_LIMIT');
  const many = await core.lint({ files: Array.from({ length: 501 }, (_, i) => ({ path: `${i}.tsx`, content: '' })) });
  assert.equal(many.checkedFiles.length, 500);
  assert.equal(many.coverage.limitFailures, 1);
  assert.equal(many.diagnostics[0].code, 'WW_LIMIT');
  for (const options of [{ maxDiagnostics: 0 }, { maxDiagnostics: 1001 }, { rules: ['WW_UNKNOWN'] }]) await assert.rejects(run('', undefined, options), { code: 'WW_ARGUMENT' });
});

test('compiler candidate parsing covers arbitrary properties, font sizes and utility axis repairs', async () => {
  for (const content of [jsx('[color:red]'), jsx('[color:var(--color-text-primry)]')]) assert.ok((await run(content)).diagnostics.length);
  assert.ok((await run(jsx('text-2xl'))).diagnostics.some(d => d.code === 'WW_CLASS_REMOVED'));
  assert.equal((await run(jsx('border-x-border-strng'))).diagnostics[0].fix?.replacement, 'border-x-border-strong');
  assert.deepEqual((await run(jsx('text-(length:--font-size-md)'))).diagnostics, []);
  assert.ok((await run(jsx('p-mdd'))).diagnostics.some(d => d.code === 'WW_TOKEN_UNKNOWN'));
});
test('on-solid tokens cannot be paired with a soft fill, and dynamic overrides preclude pairing claims', async () => {
  assert.ok((await run(jsx('bg-background-danger text-text-on-danger'))).diagnostics.some(d => d.code === 'WW_SOLID_PAIR'));
  const dynamic = await run('import { cn } from "./helpers"; export const App = () => <div className={cn("bg-accent text-text-primary", overrides)} />;');
  assert.ok(dynamic.diagnostics.some(d => d.code === 'WW_DYNAMIC'));
  assert.ok(!dynamic.diagnostics.some(d => d.code === 'WW_SOLID_PAIR'));
});

test('pairing uncertainty is local and known property equivalents alone receive fixes', async () => {
  const result = await run('export const App = () => <><div className={dynamic} /><div className="bg-accent text-text-primary" /></>;');
  assert.ok(result.diagnostics.some(d => d.code === 'WW_SOLID_PAIR'));
  const [d] = (await run('.x { fill: var(--color-text-primary); }', 'x.css')).diagnostics;
  assert.equal(d.code, 'WW_TOKEN_PROPERTY');
  assert.equal(d.fix?.replacement, 'var(--color-icon-primary)');
});

test('font-size arbitrary modifiers are line heights, and layer tokens belong in background images', async () => {
  assert.deepEqual((await run(jsx('text-[16px]/6'))).diagnostics, []);
  assert.deepEqual((await run('.x { background-image: linear-gradient(var(--color-overlay-hover), var(--color-overlay-hover)); }', 'x.css')).diagnostics, []);
});
test('structural system colors are allowed only in explicit forced-color state', async () => {
  assert.deepEqual((await run('@media (forced-colors: active) { .x { background-color: Canvas; border-color: CanvasText; } }', 'x.css')).diagnostics, []);
});

test('suggestions are compatible, deterministic, capped and not treated as fixes', async () => {
  const { compatibleTokens } = await import('../src/lint/rules.mjs');
  const { createUtilityCache } = await import('../src/lint/utilities.mjs');
  const { rankSuggestions } = await import('../src/lint/suggest.mjs');
  const fs = await import('node:fs/promises');
  const assets = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  const u = await createUtilityCache(assets)();
  const [d] = (await run('.x { color: #13579b; }', 'x.css')).diagnostics;
  const compatible = compatibleTokens('color', u);
  assert.ok(d.suggestions.every(value => compatible.includes(value.slice(6, -1))));
  assert.equal(d.suggestions.length, 3);
  assert.equal(d.fix, null);
  assert.deepEqual(rankSuggestions('a', ['c', 'b']), ['b', 'c']);
  assert.deepEqual(d, (await run('.x { color: #13579b; }', 'x.css')).diagnostics[0]);
});
test('utility designs cache normalized seeds within their selected manifest only', async () => {
  const { createUtilityCache } = await import('../src/lint/utilities.mjs');
  const fs = await import('node:fs/promises');
  const assets = JSON.parse(await fs.readFile(dataUrl, 'utf8'));
  const cache = createUtilityCache(assets);
  const defaults = Object.fromEntries(Object.entries(assets.tokens.seed.seed).map(([key, token]) => [key, token.$value]));
  assert.equal(await cache({}), await cache(defaults));
  assert.notEqual(await cache({ accent: '#7c5cff' }), await cache({}));
  const alternate = structuredClone(assets);
  alternate.tokens.utilityTheme += '\n@utility rounded-lg { border-radius: var(--radius-element); }';
  const other = await createUtilityCache(alternate)();
  assert.equal(other.available('rounded-lg'), true);
  assert.equal((await cache({})).available('rounded-lg'), false);
  assert.equal(other.theme.dataVersion, assets.dataVersion);
});

const classCodes = async classes => (await run(jsx(classes))).diagnostics.map(d => d.code);

test('padding may add the safe area of its own edge to a spacing token, and nothing else', async () => {
  for (const classes of [
    'pt-[calc(var(--spacing-xl)+var(--spacing-safe-top))]',
    'pr-[calc(var(--spacing-lg)+var(--spacing-safe-right))]',
    'pb-[calc(var(--spacing-md)_+_var(--spacing-safe-bottom))]',
    'md:pl-[calc(var(--spacing-xl)+var(--spacing-safe-left))]',
  ]) assert.deepEqual(await classCodes(classes), [], classes);
  for (const classes of [
    'pt-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]',
    'p-[calc(var(--spacing-xl)+var(--spacing-safe-top))]',
    'mt-[calc(var(--spacing-xl)+var(--spacing-safe-top))]',
    'gap-[calc(var(--spacing-xl)+var(--spacing-safe-top))]',
    'pt-[calc(16px+var(--spacing-safe-top))]',
    'pt-[calc(var(--spacing-xl)-var(--spacing-safe-top))]',
    'pt-[calc(var(--spacing-xl)+var(--spacing-safe-top)+4px)]',
    'pt-[calc(var(--spacing-xl)+var(--spacing-lg))]',
    'pt-[calc(var(--spacing-safe-top)+var(--spacing-safe-top))]',
    'pt-[calc(var(--spacing-huge)+var(--spacing-safe-top))]',
    'pt-[calc(var(--size-element-md)+var(--spacing-safe-top))]',
    'pt-[var(--spacing-safe-top)]',
    'pt-[13px]',
  ]) assert.deepEqual(await classCodes(classes), ['WW_SPACING'], classes);
});

test('a breakpoint may set the width to the element step the control already has, never to another step', async () => {
  for (const classes of ['h-element-md w-full max-md:w-element-md', 'max-md:in-data-compact:w-element-md size-element-md']) {
    assert.deepEqual(await classCodes(classes), [], classes);
  }
  const branch = 'import { cn } from "@/lib/utils"; export const App = ({ rail }) => <button className={cn("max-md:w-element-md", rail && "w-element-md")} />;';
  assert.deepEqual((await run(branch)).diagnostics.filter(d => d.code === 'WW_SIZE'), []);
  for (const classes of [
    'h-element-md md:w-element-lg',
    'h-element-md w-element-lg md:w-element-lg',
    'md:w-element-lg',
    'h-element-md md:h-element-md',
    'w-element-md md:size-element-md',
  ]) assert.deepEqual(await classCodes(classes), ['WW_SIZE'], classes);
  assert.deepEqual(await classCodes('h-element-md md:h-element-lg md:w-element-lg'), ['WW_SIZE', 'WW_SIZE']);
});

test('an SVG stroke can paint the raised base or the track of a ring, and no other background', async () => {
  const inline = token => `export const App = () => <circle style={{ stroke: "var(--${token})" }} />;`;
  for (const token of ['color-background-raised', 'color-background-track', 'color-border', 'color-accent']) {
    assert.deepEqual((await run(inline(token))).diagnostics, [], token);
    assert.deepEqual((await run(`.x { stroke: var(--${token}); }`, 'x.css')).diagnostics, [], token);
  }
  for (const token of ['color-background-red', 'color-background-chart-1', 'color-background-page', 'color-text-primary', 'spacing-md']) {
    assert.deepEqual((await run(inline(token))).diagnostics.map(d => d.code), ['WW_TOKEN_PROPERTY'], token);
  }
  assert.deepEqual(await classCodes('stroke-background-raised'), ['WW_TOKEN_PROPERTY']);
});

test('absolute spacing alone establishes safe numeric fixes; rem-based utility spacing does not', async () => {
  const numeric = (await run(jsx('p-4'))).diagnostics[0];
  assert.equal(numeric.fix, null);
  assert.ok(numeric.suggestions.includes('p-lg'));
  assert.deepEqual((await run(jsx('p-[0px] gap-[0]'))).diagnostics, []);
});
test('non-text wrappers may use disabled opacity while visible literal text may not', async () => {
  assert.deepEqual((await run('export const App = () => <span className="opacity-disabled"><svg /></span>;')).diagnostics, []);
  assert.ok((await run('export const App = () => <div className="opacity-subtle">Visible text</div>;')).diagnostics.some(d => d.code === 'WW_OPACITY'));
});

test('a literal fixes only when a static solid establishes one role and both modes match exactly', async () => {
  const content = '.x { background-color: var(--color-danger); color: #fff; }';
  const literal = (await run(content, 'x.css')).diagnostics.find(d => d.code === 'WW_COLOR_LITERAL');
  assert.equal(literal.fix?.replacement, 'var(--color-text-on-danger)');
  assert.equal(content.slice(literal.fix.start, literal.fix.end), '#fff');
  assert.equal((await run('.x { background-color: var(--color-accent); color: #fff; }', 'x.css')).diagnostics.find(d => d.code === 'WW_COLOR_LITERAL').fix, null);
});

test('solid relationships include unconditional tokens with conditional fills without unsafe global repairs', async () => {
  for (const content of [
    'import { cn } from "./utils"; export const App = () => <div className={cn("text-text-primary", selected ? "bg-accent" : "bg-background-surface")} />;',
    'import { cva } from "class-variance-authority"; const styles = cva("text-text-primary", { variants: { look: { solid: "bg-accent", plain: "bg-background-surface" } } });',
    jsx('bg-background-surface hover:bg-accent text-text-primary'),
  ]) {
    const pairing = (await run(content)).diagnostics.filter(d => d.code === 'WW_SOLID_PAIR');
    assert.ok(pairing.length > 0);
    assert.ok(pairing.every(d => d.fix === null));
  }
  const changedFill = (await run(jsx('bg-accent hover:bg-background-surface text-text-primary'))).diagnostics.find(d => d.code === 'WW_SOLID_PAIR');
  assert.equal(changedFill.fix, null);
});

test('pseudo-element fills and disabled foreground overrides do not create false solid pairs', async () => {
  assert.deepEqual((await run(jsx('text-text-secondary aria-selected:after:bg-accent'))).diagnostics, []);
  const content = 'import { cva } from "class-variance-authority"; const styles = cva("disabled:bg-background-disabled disabled:text-text-disabled", { variants: { look: { solid: "bg-accent text-text-on-accent" } } });';
  assert.deepEqual((await run(content)).diagnostics, []);
});

test('self-closing decorative children do not inherit sibling text classification', async () => {
  assert.deepEqual((await run('export const App = () => <div>Caption<img className="opacity-subtle" /></div>;')).diagnostics, []);
});

test('line-height tokens retain unknown-token and property checks', async () => {
  for (const content of ['.x { line-height: var(--line-height-smm); }', '.x { color: var(--line-height-sm); }']) {
    const result = await run(content, 'x.css');
    assert.ok(result.diagnostics.some(d => d.code === (content.includes('smm') ? 'WW_TOKEN_UNKNOWN' : 'WW_TOKEN_PROPERTY')));
  }
  assert.deepEqual((await run('.x { line-height: var(--line-height-sm); }', 'x.css')).diagnostics, []);
  assert.deepEqual((await run(jsx('text-sm leading-sm'))).diagnostics, []);
});

test('h-screen gets an exact dynamic unit fix that keeps variants', async () => {
  for (const [value, replacement] of [['h-screen', 'h-dvh'], ['md:min-h-screen', 'md:min-h-dvh'], ['max-h-screen!', 'max-h-dvh!']]) {
    const [d] = (await run(jsx(value))).diagnostics;
    assert.equal(d.code, 'WW_VIEWPORT_HEIGHT');
    assert.equal(d.fix?.replacement, replacement);
  }
  const [css] = (await run('.x { height: 100vh; }', 'x.css')).diagnostics;
  assert.equal(css.fix?.replacement, '100dvh');
  assert.equal((await run(jsx('h-[100vh]'))).diagnostics.filter(d => d.code === 'WW_VIEWPORT_HEIGHT').length, 1);
});
test('transition and stacking rules report once, suggest a token, and stay off when not selected', async () => {
  for (const [content, code, path] of [
    [jsx('transition-all'), 'WW_TRANSITION', 'src/App.tsx'],
    [jsx('z-[60]'), 'WW_Z_INDEX', 'src/App.tsx'],
    [jsx('z-[calc(var(--z-index-sticky)+1)]'), 'WW_Z_INDEX', 'src/App.tsx'],
  ]) {
    const result = await run(content, path);
    const diagnostics = result.diagnostics.filter(d => d.code === code);
    assert.equal(diagnostics.length, 1, JSON.stringify(result.diagnostics));
    assert.equal(diagnostics[0].fix, null);
  }
  const [colors] = (await run(jsx('hover:transition-colors'))).diagnostics;
  assert.equal(colors.code, 'WW_TRANSITION');
  assert.deepEqual(colors.suggestions, ['transition-control']);
  const [layer] = (await run(jsx('z-50'))).diagnostics;
  assert.equal(layer.code, 'WW_Z_INDEX');
  assert.deepEqual(layer.suggestions, ['z-sticky', 'z-overlay', 'z-popover']);
  const [css] = (await run('.x { z-index: 40; }', 'x.css')).diagnostics;
  assert.deepEqual(css.suggestions, ['var(--z-index-sticky)', 'var(--z-index-overlay)', 'var(--z-index-popover)']);
  assert.deepEqual((await run(jsx('z-50 transition-all'), 'src/App.tsx', { rules: ['WW_SPACING'] })).diagnostics, []);
  assert.deepEqual((await run(jsx('z-[var(--z-index-sticky)]'))).diagnostics, []);
  assert.deepEqual((await run(jsx('z-(--z-index-toast)'))).diagnostics, []);
  assert.deepEqual((await run(jsx('z-(--z-index-nope)'))).diagnostics.map(d => d.code), ['WW_TOKEN_UNKNOWN']);
  assert.deepEqual((await run('.x { z-index: var(--z-index-nope); }', 'x.css')).diagnostics.map(d => d.code), ['WW_TOKEN_UNKNOWN']);
});
test('placeholder copy points at the text and can be switched off with the rules option', async () => {
  const content = 'export const App = () => <p>Lorem ipsum</p>;';
  const [d] = (await run(content)).diagnostics;
  assert.equal(d.code, 'WW_PLACEHOLDER');
  assert.equal(content.slice(d.offsets.start, d.offsets.end), 'Lorem ipsum');
  assert.equal(d.fix, null);
  assert.deepEqual((await run(content, 'src/App.tsx', { rules: ['WW_SPACING'] })).diagnostics, []);
  assert.deepEqual((await run('.x { content: "Lorem ipsum"; }', 'x.css')).diagnostics, []);
});

test('v2 rules warn on v1 surface, shadow+border and hand-rolled glass patterns without breaking valid v2 UI', async () => {
  const v2Warnings = [
    ['WW_SURFACE', jsx('rounded-container border border-border bg-background-surface p-lg')],
    ['WW_SURFACE', '.card { border: 1px solid var(--color-border); background-color: var(--color-background-surface); }', 'x.css'],
    ['WW_SURFACE', 'export const App = () => <Card className="border border-border" />;'],
    ['WW_SURFACE', 'export const App = () => <Card className="shadow-med" />;'],
    ['WW_SURFACE', 'export const App = () => <Card className="ring-1 ring-border" />;'],
    ['WW_SURFACE', 'export const App = () => <Card className="ring-2 ring-accent" />;'],
    ['WW_SURFACE', 'export const App = () => <Card className="glow-accent" />;'],
    ['WW_SURFACE', 'export const App = () => <Input className="focus-visible:ring-accent" />;'],
    ['WW_SURFACE', jsx('focus:ring-accent')],
    ['WW_SURFACE', jsx('surface-panel border border-border')],
    ['WW_SURFACE', jsx('surface-panel shadow-med')],
    ['WW_SURFACE', jsx('bevel-raised')],
    ['WW_SURFACE', 'export const App = () => <Card className="shadow-inset" />;'],
    ['WW_SURFACE', 'export const App = () => <Input className="shadow-inset" />;'],
    ['WW_SURFACE', jsx('bg-background-raised shadow-inset')],
    ['WW_SHADOW_BORDER', jsx('rounded-container border border-border bg-background-raised shadow-high')],
    ['WW_SHADOW_BORDER', jsx('border shadow-med')],
    ['WW_SHADOW_BORDER', jsx('border border-border bg-background-surface shadow-low')],
    ['WW_SHADOW_BORDER', '.panel { border: 1px solid var(--color-border); box-shadow: var(--shadow-high); }', 'x.css'],
    ['WW_SHADOW_BORDER', 'import { cn } from "./utils"; export const App = ({ open }) => <div className={cn("border border-border", open && "shadow-high")} />;'],
    ['WW_GLASS', jsx('bg-background-surface backdrop-blur-lg')],
    ['WW_GLASS', jsx('backdrop-blur-md')],
    ['WW_GLASS', '.glass { backdrop-filter: blur(var(--blur-lg)); }', 'x.css'],
    ['WW_GLASS', 'export const App = () => <li className="material-thin">Row</li>;'],
    ['WW_GLASS', 'export const App = () => <main className="material-thick" />;'],
    ['WW_GLASS', jsx('material-thick bg-background-raised ring-1 ring-border shadow-high')],
  ];
  for (const [code, content, path] of v2Warnings) {
    const result = await run(content, path);
    const matching = result.diagnostics.filter(d => d.code === code);
    assert.equal(matching.length, 1, `${code} on ${content}: ${JSON.stringify(result.diagnostics)}`);
    assert.equal(matching[0].severity, 'warning');
    assert.equal(matching[0].fix, null);
    assert.deepEqual((await run(content, path, { rules: ['WW_SPACING'] })).diagnostics, []);
  }

  // Border + elevation shadow on Card reports WW_SURFACE only, never a contradictory ring-1 ring-border suggestion.
  const cardShadowBorder = await run('export const App = () => <Card className="border border-border shadow-med" />;');
  assert.ok(cardShadowBorder.diagnostics.every(d => d.code === 'WW_SURFACE'));
  // Border + bg-background-surface + shadow-low reports WW_SHADOW_BORDER only.
  const shadowedSurface = await run(jsx('border border-border bg-background-surface shadow-low'));
  assert.deepEqual(shadowedSurface.diagnostics.map(d => d.code), ['WW_SHADOW_BORDER']);

  const v2Valid = [
    jsx('rounded-container surface-panel p-lg'),
    jsx('rounded-container bg-background-raised ring-1 ring-border shadow-high'),
    jsx('rounded-container border border-transparent bg-background-surface shadow-panel'),
    jsx('border-0 bg-accent gloss-on-accent shadow-med'),
    jsx('border border-transparent bg-background-inverse shadow-med'),
    jsx('border border-border bg-background-sunken shadow-inset'),
    jsx('border border-border bg-background-sunken rounded-container p-lg'),
    jsx('border-b border-border bg-background-surface'),
    jsx('border-t border-border shadow-high'),
    jsx('rounded-full border border-transparent bg-background-track shadow-inset'),
    jsx('surface-heat-track glow-accent'),
    'export const App = () => <Input className="bg-background-well border border-border-strong focus-visible:border-focus-ring focus-visible:ring-4 focus-visible:ring-border focus-visible:glow-accent" />;',
    'export const App = () => <button className="aria-pressed:ring-2 aria-pressed:ring-accent" />;',
    jsx('material-thick ring-1 ring-border shadow-high'),
    'export const App = () => <header className="sticky top-0 material-thin" />;',
    jsx('material-chrome shadow-med'),
    'export const App = () => <div className="rounded-shell surface-panel p-sm"><div className="rounded-page surface-picked p-md" /></div>;',
    jsx('rounded-[max(calc(var(--radius-shell)-var(--spacing-xs)),0px)] border border-border bg-background-sunken'),
    jsx('rounded-[calc(var(--radius-element)-var(--spacing-2xs)-var(--border-width))] surface-seat'),
  ];
  for (const content of v2Valid) {
    assert.deepEqual((await run(content)).diagnostics, [], `expected clean: ${content}`);
  }
});

test('inline ignore comments apply after rules run and validate reportUnusedIgnores', async () => {
  const waived = [
    '// werewolf-lint-disable-next-line WW_SPACING: third-party chart gap',
    'export const Chart = () => <div className="p-4" />;',
  ].join('\n');
  assert.deepEqual((await run(waived)).diagnostics, []);

  const missingReason = [
    '// werewolf-lint-disable-next-line WW_SPACING',
    'export const Chart = () => <div className="p-4" />;',
  ].join('\n');
  assert.deepEqual((await run(missingReason)).diagnostics.map(d => d.code), ['WW_IGNORE_NO_REASON', 'WW_SPACING']);

  const unused = [
    '// werewolf-lint-disable-next-line WW_SPACING: stale waiver',
    'export const Chart = () => <div className="p-md" />;',
  ].join('\n');
  assert.deepEqual((await run(unused)).diagnostics, []);
  assert.deepEqual((await run(unused, undefined, { reportUnusedIgnores: true })).diagnostics.map(d => d.code), ['WW_IGNORE_UNUSED']);

  await assert.rejects(run(unused, undefined, { reportUnusedIgnores: 'yes' }), { code: 'WW_ARGUMENT' });
});

test('WW_MOTION warns about motion outside the system and leaves token motion alone', async () => {
  const warned = [
    [jsx('transition-control duration-300'), 'duration-medium'],
    [jsx('transition-opacity duration-[150ms]'), 'duration-fast'],
    [jsx('hover:duration-500 transition-opacity'), 'hover:duration-slow'],
    [jsx('animate-bounce'), 'motion-safe:animate-pulse'],
    [jsx('motion-safe:animate-ping'), 'motion-safe:animate-pulse'],
    [jsx('animate-spin'), 'motion-safe:animate-spin'],
    [jsx('hover:scale-105'), 'hover:overlay-hover'],
    [jsx('group-hover:scale-110'), 'hover:overlay-hover'],
    [jsx('transition-transform duration-medium'), 'motion-safe:transition-transform'],
    [jsx('transition-[opacity,translate] duration-medium'), 'motion-safe:transition-[opacity,translate]'],
    [jsx('starting:-translate-y-full'), 'motion-safe:starting:-translate-y-full'],
    [jsx('ease-spring duration-medium'), 'duration-spring'],
    [jsx('motion-safe:transition-transform duration-medium'), 'transition-none'],
    ['export const App = () => <div style={{ transition: "opacity 200ms" }} />;', 'var(--duration-fast)'],
    ['.x { transition-duration: .3s; }', 'var(--duration-medium)', 'x.css'],
  ];
  for (const [content, suggestion, path] of warned) {
    const found = (await run(content, path)).diagnostics.filter(d => d.code === 'WW_MOTION');
    assert.equal(found.length, 1, content);
    assert.equal(found[0].severity, 'warning', content);
    assert.equal(found[0].fix, null, content);
    assert.equal(found[0].suggestions[0], suggestion, content);
  }
  const clean = [
    jsx('transition-control duration-fast ease-standard motion-safe:active:scale-pressed'),
    jsx('duration-0 transition-opacity'),
    jsx('duration-(--duration-loop) motion-safe:animate-pulse'),
    jsx('animate-spin motion-reduce:animate-none'),
    jsx('transition-transform motion-reduce:transition-none'),
    jsx('transition-[translate,opacity] duration-slow ease-enter starting:opacity-0 motion-safe:starting:-translate-y-full'),
    jsx('transition-none motion-safe:transition-[translate] duration-seat ease-seat'),
    jsx('motion-safe:transition-[translate] motion-safe:duration-seat motion-safe:ease-seat'),
    jsx('data-[state=closed]:animate-exit-collapse'),
    '.x { transition: opacity var(--duration-fast) var(--ease-standard); }',
    '.x { animation: marquee 80s linear infinite; }',
    '.x { transition: none; animation-duration: 0s; }',
  ];
  for (const content of clean) {
    const result = await run(content, content.startsWith('.') ? 'x.css' : undefined);
    assert.deepEqual(result.diagnostics.filter(d => d.code === 'WW_MOTION'), [], content);
  }
});

test('border, outline and background properties that are not colors take their own tokens', async () => {
  const codes = async (property, value) => (await run(`.x { ${property}: ${value}; }`, 'x.css')).diagnostics.map(d => d.code);
  const valid = [
    ['border-spacing', 'var(--spacing-xs)'],
    ['border-radius', 'var(--radius-element)'],
    ['border-top-left-radius', 'var(--radius-element)'],
    ['border-start-end-radius', 'var(--radius-element)'],
    ['border-radius', 'calc(var(--radius-element) - var(--spacing-2xs))'],
    ['border-width', 'var(--border-width)'],
    ['border-inline-start-width', 'var(--border-width)'],
    ['border-inline-start-color', 'var(--color-border)'],
    ['border', 'var(--border-width) solid var(--color-border)'],
    ['outline-width', 'var(--outline-width-focus-ring)'],
    ['outline-offset', 'var(--outline-offset-focus-ring)'],
    ['outline', 'var(--outline-width-focus-ring) solid var(--color-focus-ring)'],
    ['background-position', 'var(--spacing-md) center'],
  ];
  for (const [property, value] of valid) assert.deepEqual(await codes(property, value), [], `${property}: ${value}`);
  const wrong = [
    ['border-spacing', 'var(--color-accent)'],
    ['border-radius', 'var(--color-border)'],
    ['border-width', 'var(--color-border)'],
    ['border-color', 'var(--radius-element)'],
    ['border-inline-start-color', 'var(--spacing-xs)'],
    ['outline-color', 'var(--outline-width-focus-ring)'],
    ['border', 'var(--radius-element) solid var(--color-border)'],
  ];
  for (const [property, value] of wrong) assert.deepEqual(await codes(property, value), ['WW_TOKEN_PROPERTY'], `${property}: ${value}`);
});

test('the chart files that add installs carry no lint errors', async () => {
  const root = new URL('../../../registry/werewolf/', import.meta.url);
  const errors = [];
  let count = 0;
  for (const folder of ['lib/chart/', 'vue/lib/chart/', 'svelte/lib/chart/', 'angular/lib/chart/']) {
    for (const name of await readdir(new URL(folder, root))) {
      if (!/\.tsx?$/.test(name)) continue;
      count++;
      const result = await run(await readFile(new URL(folder + name, root), 'utf8'), folder + name);
      errors.push(...result.diagnostics.filter(d => d.severity === 'error').map(d => `${d.file}:${d.range.start.line} ${d.message}`));
    }
  }
  assert.ok(count > 4);
  assert.deepEqual(errors, []);
});
