import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';
import { dtcgTokensToCss, resolveDtcgExport } from '@werewolf-ui/tokens/resolve';
import { evaluate } from '../src/native/expr.mjs';

const repo = new URL('../../../', import.meta.url);
const readText = (relative) => fs.readFile(new URL(relative, repo), 'utf8');
const spec = JSON.parse(await readText('components/switch.spec.json'));
const source = await readText('registry/werewolf/ui/switch.tsx');

const alias = JSON.parse(await readText('tokens/alias.json'));
const files = await renderTokens({ seed: readSeed(new URL('tokens/seed.json', repo)), alias, platforms: ['ios', 'web'] });
const file = (name) => files.find((f) => f.path === name).content;
const jsonFiles = Object.fromEntries(files.filter((f) => f.path.startsWith('json/')).map((f) => [f.path.slice('json/'.length), f.content]));
const mouseJson = dtcgTokensToCss(resolveDtcgExport(jsonFiles['werewolf.resolver.json'], jsonFiles, { theme: 'dark', input: 'mouse' }));
const swiftDark = file('ios/WerewolfDark.swift');

const px = (value) => parseFloat(value);
const mouse = {
  'size-element-sm': px(mouseJson['size-element-sm']),
  'size-element-md': px(mouseJson['size-element-md']),
  'size-element-lg': px(mouseJson['size-element-lg']),
  'size-element-xl': px(mouseJson['size-element-xl']),
  'border-width': px(mouseJson['border-width']),
  'spacing-xs': px(mouseJson['spacing-xs']),
};
const nativeValue = (name) => Number(swiftDark.match(new RegExp(`static let ${name}: CGFloat = ([\\d.]+)`))[1]);
const touch = {
  ...mouse,
  'size-element-md': nativeValue('sizeElementMd'),
  'size-element-lg': nativeValue('sizeElementLg'),
  'size-element-xl': nativeValue('sizeElementXl'),
};
const ladders = { mouse, touch };

const SIZES = ['md', 'lg', 'xl'];

const calcOf = (text, marker) => {
  const at = text.indexOf(marker);
  assert.ok(at > -1, `switch.tsx has no ${marker}`);
  const open = text.indexOf('calc(', at);
  let depth = 0;
  let i = open + 'calc'.length;
  for (; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    if (text[i] === ')') { depth -= 1; if (depth === 0) break; }
  }
  return text.slice(open + 'calc('.length, i);
};

const evaluateCalc = (calc, tokens) => {
  const withTokens = calc.replace(/var\(--([a-z0-9-]+)\)/g, ' $1 ');
  return evaluate(withTokens, { tokens });
};

const sectionOf = (name) => {
  const start = source.indexOf(name);
  assert.ok(start > -1, name);
  return source.slice(start);
};

const trackBlock = sectionOf('const switchCva = cva(');
const thumbBlock = sectionOf('const switchThumbCva = cva(');

const sizeLine = (block, size) => {
  const start = block.indexOf(`${size}:`);
  assert.ok(start > -1, `no ${size} entry`);
  const end = block.indexOf('\n      },', start);
  return block.slice(start, end > start ? end : undefined);
};

const exprOf = (binding, label) => {
  assert.ok(binding && typeof binding === 'object' && typeof binding.expr === 'string', `${label} is an { expr } binding`);
  return binding.expr;
};

test('the spec states the track height and the thumb geometry as expressions', () => {
  exprOf(spec.tokens.base.root.height, 'root height');
  exprOf(spec.tokens.base.thumb.height, 'thumb height');
  exprOf(spec.tokens.base.thumb.width, 'thumb width');
  exprOf(spec.tokens.base.thumb['offset-inline-start'], 'thumb rest offset');
  exprOf(spec.tokens.states.checked.thumb['offset-inline-start'], 'thumb checked offset');
  assert.equal(spec.tokens.base.thumb['padding-inline'], undefined, 'the thumb offset is not a padding');
  assert.equal(spec.tokens.states.checked.thumb['padding-inline'], undefined);
});

for (const [name, tokens] of Object.entries(ladders)) {
  for (const size of SIZES) {
    test(`${name} ladder, size ${size}: track height expr equals the calc in switch.tsx`, () => {
      const web = evaluateCalc(calcOf(sizeLine(trackBlock, size), 'h-[calc('), tokens);
      const native = evaluate(exprOf(spec.tokens.base.root.height, 'root height'), { tokens, props: { size } });
      assert.equal(native, web);
      assert.equal(native, tokens[`size-element-${size}`] / 2 + 2 * tokens['border-width']);
    });

    test(`${name} ladder, size ${size}: thumb size expr equals the calc in switch.tsx`, () => {
      const web = evaluateCalc(calcOf(sizeLine(thumbBlock, size), 'size-[calc('), tokens);
      for (const property of ['height', 'width']) {
        assert.equal(evaluate(exprOf(spec.tokens.base.thumb[property], `thumb ${property}`), { tokens, props: { size } }), web, property);
      }
    });

    test(`${name} ladder, size ${size}: thumb positions match from the outer track edge`, () => {
      // CSS translates the thumb from inside the border. Native lays it out from the outer edge.
      assert.match(trackBlock.split('const switchThumbCva')[0], /\sborder\s/);
      const border = tokens['border-width'];
      const webChecked = evaluateCalc(calcOf(sizeLine(thumbBlock, size), 'data-[state=checked]:translate-x-[calc('), tokens);
      const webRest = evaluateCalc(calcOf(thumbBlock, 'translate-x-[calc('), tokens);
      const nativeChecked = evaluate(exprOf(spec.tokens.states.checked.thumb['offset-inline-start'], 'checked offset'), { tokens, props: { size } });
      const nativeRest = evaluate(exprOf(spec.tokens.base.thumb['offset-inline-start'], 'rest offset'), { tokens, props: { size } });
      assert.equal(nativeChecked, border + webChecked);
      assert.equal(nativeRest, border + webRest);
      assert.equal(nativeChecked - nativeRest, webChecked - webRest);
    });
  }
}

test('the touch ladder gives track heights 20, 24 and 26 for md, lg and xl', () => {
  const heights = SIZES.map((size) => evaluate(spec.tokens.base.root.height.expr, { tokens: touch, props: { size } }));
  assert.deepEqual(heights, [20, 24, 26]);
});

test('the thumb stays inside the track at every size on both ladders', () => {
  for (const tokens of Object.values(ladders)) {
    for (const size of SIZES) {
      const props = { size };
      const track = evaluate(spec.tokens.base.root.height.expr, { tokens, props });
      const thumb = evaluate(spec.tokens.base.thumb.height.expr, { tokens, props });
      const rest = evaluate(spec.tokens.base.thumb['offset-inline-start'].expr, { tokens, props });
      const checked = evaluate(spec.tokens.states.checked.thumb['offset-inline-start'].expr, { tokens, props });
      const width = tokens[`size-element-${size}`];
      const border = tokens['border-width'];
      assert.ok(thumb > 0 && thumb < track - 2 * border, `${size} thumb fits the inside height`);
      assert.ok(checked + thumb <= width - 2 * border + 0.0001, `${size} checked thumb stays inside the width`);
      assert.ok(checked > rest, `${size} moves toward the end`);
      assert.equal(rest - border, tokens['spacing-xs'] / 2);
      assert.equal(width - checked - thumb, rest);
    }
  }
});
