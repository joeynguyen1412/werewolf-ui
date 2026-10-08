import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scoreClassAnswer, summarizeClass, classWords, markup, NUMERIC_SPACING } from '../src/class-score.mjs';
import { colorSuffixes, classList, themeCss, solidPairs, textColorClasses, writeClassVariants, CLASS_SKIP_PROMPTS } from '../src/classes.mjs';
import { classChecker } from '../src/tailwind-check.mjs';
import { baseTokens } from '../src/kits.mjs';

// A fake variant: valid classes are a fixed set, so scorer tests don't need the compiler.
const VALID = new Set(['flex', 'gap-sm', 'p-md', 'p-4', 'gap-2', 'w-[13px]', 'bg-[#0a0a0a]', 'rounded-element', 'text-sm',
  'bg-background-surface', 'bg-blue', 'bg-danger', 'bg-accent', 'text-text-primary', 'text-text-on-blue', 'text-text-on-danger',
  'text-icon-on-danger', 'text-text-on-accent', 'hover:overlay-hover', 'size-8']);
const V = {
  valid: (c) => VALID.has(c),
  solids: { 'bg-blue': ['text-text-on-blue'], 'bg-danger': ['text-text-on-danger', 'text-icon-on-danger'], 'bg-accent': ['text-text-on-accent'] },
  textColors: ['text-text-primary', 'text-text-on-blue', 'text-text-on-danger', 'text-icon-on-danger', 'text-text-on-accent'],
};
const html = (body) => `Here you go:\n\`\`\`html\n${body}\n\`\`\``;

test('class words from class, className, template and cn() values', () => {
  assert.deepEqual(classWords('"flex  gap-sm"'), ['flex', 'gap-sm']);
  assert.deepEqual(classWords('{`p-md ${open ? "x" : ""}`}'), ['p-md']);
  assert.deepEqual(classWords('{cn("flex", ok && "bg-blue")}'), ['flex', 'bg-blue']);
  const nodes = markup('<div className="flex"><img class="size-8" src="a.png"><span>Hi</span></div>');
  assert.deepEqual(nodes.map((n) => n.type), ['open', 'open', 'open', 'text', 'close', 'close']);
  assert.equal(nodes[1].selfClosing, true);
});

test('invalid, numeric spacing, arbitrary values and palette classes', () => {
  const s = scoreClassAnswer(html('<div class="flex gap-2 p-4 p-md w-[13px] bg-[#0a0a0a] text-primary bg-red-500 text-white group">'
    + '<p class="text-text-primary text-sm">Hi</p></div><div class="p-[13px] -mt-2 p-0">x</div>'), V);
  assert.deepEqual(s.invalid.sort(), ['-mt-2', 'bg-red-500', 'p-0', 'p-[13px]', 'text-primary', 'text-white'].sort());
  assert.deepEqual(s.numericSpacing.sort(), ['-mt-2', 'gap-2', 'p-4', 'p-[13px]'].sort());
  assert.deepEqual(s.arbitrary.sort(), ['bg-[#0a0a0a]', 'w-[13px]']);
  assert.deepEqual(s.arbitraryColors, ['bg-[#0a0a0a]']);
  assert.deepEqual(s.palette.sort(), ['bg-red-500', 'text-white']);
  assert.equal(s.classes, 15);
});

test('numeric spacing regex matches the registry check', () => {
  for (const bad of ['p-4', 'px-2', 'py-1.5', 'gap-x-1', 'space-y-4', '-mt-2', 'hover:px-3', 'sm:p-6', 'm-px', 'p-[13px]', 'gap-(--spacing-md)']) assert.ok(NUMERIC_SPACING.test(bad), bad);
  for (const good of ['p-md', 'gap-sm', 'size-4', 'w-64', 'p-0', 'top-1/2', 'w-[13px]']) assert.ok(!NUMERIC_SPACING.test(good), good);
});

test('text on a solid: inherited text is caught, own on-* class passes, nearest fill decides', () => {
  const s = scoreClassAnswer(html([
    '<div class="bg-blue text-text-primary">AB</div>', // wrong text color on the solid
    '<div class="bg-blue"><span>CD</span></div>', // no text color, inherited text on the solid
    '<div class="bg-blue text-text-on-blue"><span>EF</span></div>', // own on-* class, inherited: fine
    '<button class="bg-danger text-text-on-danger">Delete</button>', // status pair: fine
    '<button class="bg-danger"><span class="text-icon-on-danger">x</span></button>', // icon-on pair on the child: fine
    '<div class="bg-blue"><div class="bg-background-surface"><p>GH</p></div></div>', // nearest fill is not a solid
    '<span class="bg-blue size-2"></span>', // a dot without text
    '<button class="hover:bg-accent">Go</button>', // only on hover: not counted
  ].join('\n')), V);
  assert.deepEqual(s.textOnSolid, ['bg-blue + text-text-primary: AB', 'bg-blue: CD']);
});

test('classes defined in the answer\'s own <style> are not invalid', () => {
  const s = scoreClassAnswer('<style>.avatar{color:#fff}</style><div class="avatar flex">A</div>', V);
  assert.deepEqual(s.invalid, []);
  assert.equal(s.styleColors, 1);
});

test('summary sums per answer and lists frequent invalid classes', () => {
  const a = scoreClassAnswer('<div class="text-primary p-4 flex">a</div>', V);
  const b = scoreClassAnswer('<div class="text-primary bg-surface">b</div>', V);
  const s = summarizeClass([a, b]);
  assert.equal(s.invalid, 3);
  assert.equal(s.classes, 5);
  assert.equal(s.invalidRate, 0.6);
  assert.equal(s.numericSpacing, 1);
  assert.deepEqual(s.topInvalid, ['text-primary (2)', 'bg-surface (1)']);
});

test('short aliases drop the doubled word and keep the long name on a collision', () => {
  const names = ['color-background-surface', 'color-background-red', 'color-red', 'color-text-primary', 'color-text-on-red', 'color-icon-primary', 'color-border', 'color-border-control', 'color-focus-ring', 'color-accent'];
  const s = colorSuffixes(names, { short: true });
  assert.equal(s['background-color']['background-surface'], 'surface');
  assert.equal(s['background-color']['background-red'], 'background-red', 'bg-red is the solid');
  assert.equal(s['background-color'].red, 'red');
  assert.equal(s['text-color']['text-primary'], 'primary');
  assert.equal(s['text-color']['icon-primary'], 'icon-primary');
  assert.equal(s['border-color'].border, 'default');
  assert.equal(s['border-color']['border-control'], 'control');
  assert.equal(colorSuffixes(names)['text-color']['text-primary'], 'text-primary');
  assert.deepEqual(solidPairs(names, { short: true })['bg-red'], ['text-on-red']);
  assert.deepEqual(solidPairs(names)['bg-red'], ['text-text-on-red']);
  assert.ok(textColorClasses(names, { short: true }).includes('text-primary'));
  assert.ok(CLASS_SKIP_PROMPTS.has('p10-theme'));
});

let theme;
before(async () => {
  const { tokens, tailwindCss } = await baseTokens({ withCss: true });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-class-'));
  theme = { tokens, tailwindCss, variants: writeClassVariants(dir, tokens, tailwindCss) };
});

test('every class in each variant list produces CSS with the real Tailwind compiler, values unchanged', async () => {
  for (const [id, v] of Object.entries(theme.variants)) {
    const valid = await classChecker(v.cssPath);
    const missing = v.list.map((x) => x.cls).filter((c) => !valid(c));
    assert.deepEqual(missing, [], id);
    for (const c of ['flex', 'p-4', 'hover:overlay-hover', 'focus-visible:focus-ring']) assert.ok(valid(c), `${id}: ${c}`);
    for (const c of ['bg-red-500', 'text-white', 'rounded-lg', 'font-bold', 'bg-overlay-hover']) assert.ok(!valid(c), `${id}: ${c}`);
  }
  const values = (id) => theme.variants[id].list.map((x) => x.value).sort();
  assert.deepEqual(values('class-current'), values('class-short'));
});

test('each variant knows only its own spelling', async () => {
  const cur = await classChecker(theme.variants['class-current'].cssPath);
  const short = await classChecker(theme.variants['class-short'].cssPath);
  for (const c of ['text-text-primary', 'bg-background-surface', 'border-border-control', 'border-border']) { assert.ok(cur(c), c); assert.ok(!short(c), c); }
  for (const c of ['text-primary', 'bg-surface', 'border-control', 'border-default', 'placeholder-tertiary']) { assert.ok(short(c), c); assert.ok(!cur(c), c); }
  for (const c of ['bg-red', 'bg-background-red', 'text-icon-primary', 'p-md', 'text-heading-1']) { assert.ok(cur(c), c); assert.ok(short(c), c); }
  assert.throws(() => themeCss('/* empty */', Object.keys(theme.tokens), { short: true }), /has no --/);
  assert.ok(classList(theme.tokens).some((x) => x.cls === 'text-text-on-red'));
});
