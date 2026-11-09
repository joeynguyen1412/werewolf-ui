import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';
import { createCore } from '../src/index.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { tokenReference } from '../src/native/mapping/naming.mjs';
import {
  boundReferences,
  checkOutputRules,
  evaluate,
  expectedReferences,
  propertyBlocks,
  tokenFields,
  tokenReferences,
} from './helpers/native-source.mjs';

const PLATFORM = 'swift';
const VERSION = '0.0.0-test';
const manifestUrl = new URL('../data/manifest.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const readJson = (relative) => JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));

const RUNTIME_PARTS = new Set(['hitArea']);
const RUNTIME_TOKENS = new Set(['size-target-min', 'scale-pressed']);

const repo = new URL('../../../', import.meta.url);
const generated = await renderTokens({
  seed: readSeed(new URL('tokens/seed.json', repo)),
  alias: readJson('../../../tokens/alias.json'),
  chart: readJson('../../../tokens/chart-palette.json').order,
  platforms: ['ios'],
});
const tokensSource = generated.find((file) => file.path === 'ios/WerewolfTokens.swift').content;
const fields = tokenFields(tokensSource, PLATFORM);

const core = await createCore({ dataUrl: manifestUrl });

function candidates() {
  const list = [];
  for (const name of ['tag', 'chip']) {
    const spec = readJson(`./fixtures/native-swift/${name}.json`);
    list.push({ label: `fixture ${name}`, name, ir: resolveSpec(spec, { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens }) });
  }
  for (const { name } of core.native.list({ platform: 'ios' })) list.push({ label: `component ${name}`, name, ir: core.native.resolve({ name }) });
  return list;
}

const supported = [];
const unsupported = [];
for (const candidate of candidates()) {
  try {
    supported.push({ ...candidate, output: emitSwift(candidate.ir, { version: VERSION }) });
  } catch (error) {
    if (!error.unsupported) throw error;
    unsupported.push(candidate.label);
  }
}

test('the check covers the fixtures and every component the Swift emitter supports', () => {
  const labels = supported.map((entry) => entry.label);
  assert.ok(labels.includes('fixture tag') && labels.includes('fixture chip'), labels.join(', '));
  assert.ok(unsupported.every((label) => label.startsWith('component ')), unsupported.join(', '));
});

for (const { label, ir, output } of supported) {
  const source = output.content;

  test(`${label}: every expected token reference is in the branch of its variant and state`, () => {
    const blocks = propertyBlocks(source, PLATFORM);
    const seen = new Set();
    for (const combination of ir.combinations) {
      const selection = Object.fromEntries(Object.entries(combination).filter(([key]) => key !== 'state' && key !== 'bindings'));
      const bound = new Map();
      for (const binding of combination.bindings) {
        if (RUNTIME_PARTS.has(binding.part)) continue;
        bound.set(`${binding.part}.${binding.property}`, binding);
      }
      for (const [key, node] of blocks) {
        const code = evaluate(node, selection, combination.state);
        const binding = bound.get(key);
        const where = `${key} for ${JSON.stringify(selection)} in state ${combination.state}`;
        if (!binding) {
          assert.equal(code, 'nil', `${where} must be unset`);
          continue;
        }
        seen.add(key);
        for (const reference of expectedReferences(binding, selection, PLATFORM)) {
          const allowed = RUNTIME_TOKENS.has(binding.token);
          assert.ok(code.includes(reference) || allowed, `${where} must use ${reference}, got ${code}`);
        }
      }
      for (const key of bound.keys()) assert.ok(blocks.has(key), `${key} has no generated property`);
    }
    for (const key of blocks.keys()) assert.ok(seen.has(key), `${key} is generated but never bound`);
  });

  test(`${label}: no reference names a token that no binding binds`, () => {
    const bound = boundReferences(ir, PLATFORM);
    const referenced = tokenReferences(source, PLATFORM);
    assert.ok(referenced.size > 0);
    const extra = [...referenced].filter((reference) => !bound.has(reference));
    assert.deepEqual(extra, []);
    const unused = [...bound].filter((reference) => !referenced.has(reference));
    const allowed = new Set([...RUNTIME_TOKENS].map((name) => tokenReference(name, { platform: PLATFORM })));
    assert.deepEqual(unused.filter((reference) => !allowed.has(reference)), []);
  });

  test(`${label}: every referenced token exists in the rendered WerewolfTokens.swift`, () => {
    const missing = [...tokenReferences(source, PLATFORM)].filter((reference) => !fields.has(reference));
    assert.deepEqual(missing, []);
  });

  test(`${label}: interactive roots call the hit area, press scale and animation go through the reduce-motion helpers`, () => {
    assert.deepEqual(checkOutputRules(source, ir, PLATFORM), []);
  });
}

test('the helper finds the branch of each variant and state in a generated property', () => {
  const chip = supported.find((entry) => entry.label === 'fixture chip');
  const blocks = propertyBlocks(chip.output.content, PLATFORM);
  const overlay = blocks.get('root.overlay');
  assert.equal(evaluate(overlay, { variant: 'solid' }, 'pressed'), 't.colorOverlayPressedOnAccent');
  assert.equal(evaluate(overlay, { variant: 'ghost' }, 'hover'), 't.colorOverlayHover');
  assert.equal(evaluate(overlay, { variant: 'ghost' }, 'default'), 'nil');
  assert.equal(evaluate(blocks.get('root.background-color'), { variant: 'solid' }, 'disabled'), 't.colorBackgroundDisabled');
});

test('the checks catch a wrong token in a branch, an unbound reference, a missing hit area and a bypassed press scale', () => {
  const chip = supported.find((entry) => entry.label === 'fixture chip');
  const source = chip.output.content;

  const wrong = source.replace('return t.colorOverlayPressedOnAccent', 'return t.colorOverlayHoverOnAccent');
  const blocks = propertyBlocks(wrong, PLATFORM);
  assert.equal(evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed'), 't.colorOverlayHoverOnAccent');
  const expected = expectedReferences({ token: 'color-overlay-pressed-on-accent' }, {}, PLATFORM)[0];
  assert.ok(!evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed').includes(expected));

  const unbound = source.replace('return t.colorTextOnAccent', 'return t.colorTextInverse');
  assert.ok(![...boundReferences(chip.ir, PLATFORM)].includes('t.colorTextInverse'));
  assert.ok(tokenReferences(unbound, PLATFORM).has('t.colorTextInverse'));

  assert.deepEqual(checkOutputRules(source.replace('.werewolfHitArea()', ''), chip.ir, PLATFORM), ['interactive root without .werewolfHitArea()']);
  assert.ok(checkOutputRules(source.replace('.werewolfPressScale(', '.scaleEffect('), chip.ir, PLATFORM).length > 0);
  assert.ok(checkOutputRules(source.replace('motion.animation(', 'Animation.easeIn('), chip.ir, PLATFORM).some((problem) => /reduce-motion/.test(problem)));

  const missingToken = tokenFields(tokensSource, PLATFORM);
  assert.ok(!missingToken.has('t.colorTextInverse2'));
});
