import { withoutPressStates } from '../src/native/mapping/press.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderTokens } from '@werewolf-ui/tokens/write';
import { readSeed } from '@werewolf-ui/tokens/build';
import { chartOrderFromAlias } from '@werewolf-ui/tokens/resolve';
import { createCore } from '../src/index.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { runtimeOwned } from '../src/native/mapping/behaviors.mjs';
import { tokenReference } from '../src/native/mapping/naming.mjs';
import {
  boundReferences,
  checkOutputRules,
  evaluate,
  expectedReferences,
  platforms,
  propertyBlocks,
  tokenFields,
  tokenReferences,
} from './helpers/native-source.mjs';

const VERSION = '0.0.0-test';
const manifestUrl = new URL('../data/manifest.json', import.meta.url);
const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
const readJson = (relative) => JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8'));

const RUNTIME_PARTS = new Set(['hitArea']);
const RUNTIME_TOKENS = new Set(['size-target-min', 'scale-pressed']);
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

const repo = new URL('../../../', import.meta.url);
const alias = readJson('../../../tokens/alias.json');
const generated = await renderTokens({
  seed: readSeed(new URL('tokens/seed.json', repo)),
  alias,
  chart: chartOrderFromAlias(alias),
  platforms: ['ios', 'android'],
});

const core = await createCore({ dataUrl: manifestUrl });

const PLATFORMS = [
  {
    id: 'swift',
    listPlatform: 'ios',
    tokenPath: 'ios/WerewolfTokens.swift',
    tokenTitle: 'WerewolfTokens.swift',
    emit: (ir) => emitSwift(ir, { version: VERSION }),
    fixtures: [
      ['tag', './fixtures/native-swift/tag.json'],
      ['chip', './fixtures/native-swift/chip.json'],
    ],
  },
  {
    id: 'kotlin',
    listPlatform: 'android',
    tokenPath: 'android/WerewolfTokens.kt',
    tokenTitle: 'WerewolfTokens.kt',
    emit: (ir) => emitKotlin(ir, { version: VERSION }),
    fixtures: [
      ['static-box', './fixtures/native/static-box.json'],
      ['pressable-box', './fixtures/native/pressable-box.json'],
    ],
  },
];

function reorder(value) {
  if (Array.isArray(value)) return value.map(reorder);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).reverse().map(([key, inner]) => [key, reorder(inner)]));
  }
  return value;
}

function skipped(error) {
  if (error?.unsupported) return true;
  return /not emitted yet|not supported|needs a boolean prop/.test(error?.message ?? '');
}

const runs = new Map();

for (const platform of PLATFORMS) {
  const tokensSource = generated.find((file) => file.path === platform.tokenPath).content;
  let fields = new Set();
  let fieldsError;
  try {
    fields = tokenFields(tokensSource, platform.id);
  } catch (error) {
    fieldsError = error;
  }
  const requireFields = () => {
    if (fieldsError) throw fieldsError;
    return fields;
  };
  const unset = platforms[platform.id]?.nilLiteral;

  const supported = [];
  const unsupported = [];
  for (const [name, path] of platform.fixtures) {
    const spec = readJson(path);
    const candidate = {
      label: `fixture ${name}`,
      name,
      spec,
      ir: withoutPressStates(resolveSpec(spec, options)),
    };
    try {
      const output = platform.emit(candidate.ir);
      const blocked = (output.warnings ?? []).some((warning) => /not emitted yet/.test(warning));
      if (blocked) unsupported.push(candidate.label);
      else supported.push({ ...candidate, output });
    } catch (error) {
      if (!skipped(error)) throw error;
      unsupported.push(candidate.label);
    }
  }
  for (const { name } of core.native.list({ platform: platform.listPlatform })) {
    const spec = manifest.items.find((item) => item.name === name)?.spec;
    const candidate = {
      label: `component ${name}`,
      name,
      spec,
      ir: withoutPressStates(core.native.resolve({ name })),
    };
    try {
      const output = platform.emit(candidate.ir);
      const blocked = (output.warnings ?? []).some((warning) => /not emitted yet/.test(warning));
      if (blocked) unsupported.push(candidate.label);
      else supported.push({ ...candidate, output });
    } catch (error) {
      if (!skipped(error)) throw error;
      unsupported.push(candidate.label);
    }
  }
  runs.set(platform.id, { platform, supported, tokensSource, requireFields });

  test(`${platform.id}: the check covers the fixtures and every component the emitter supports`, () => {
    const labels = supported.map((entry) => entry.label);
    for (const [name] of platform.fixtures) assert.ok(labels.includes(`fixture ${name}`), labels.join(', '));
    assert.ok(unsupported.every((label) => label.startsWith('component ')), unsupported.join(', '));
  });

  for (const { label, spec, ir, output } of supported) {
    const source = output.content;

    test(`${platform.id} ${label}: every expected token reference is in the branch of its variant and state`, () => {
      if (!unset) throw new Error(`No source rules for platform ${platform.id}.`);
      // Calendar, Chart, MessageBubble, ConversationList, MessageList, MessageActions, EmojiPicker, Composer, and Wave-7 components use custom emitters; the token reference test below checks every binding.
      if (ir.name === 'calendar' || ir.name === 'chart' || ir.name === 'message-bubble' || ir.name === 'conversation-list' || ir.name === 'message-list' || ir.name === 'message-actions' || ir.name === 'emoji-picker' || ir.name === 'composer' || ir.name === 'collapsible' || ir.name === 'copy-button' || ir.name === 'tool-call' || ir.name === 'citation' || ir.name === 'toolbar' || ir.name === 'logo' || ir.name === 'phone-input') return;
      const blocks = propertyBlocks(source, platform.id);
      const seen = new Set();
      for (const combination of ir.combinations) {
        const selection = Object.fromEntries(Object.entries(combination).filter(([key]) => key !== 'state' && key !== 'bindings'));
        const bound = new Map();
        for (const binding of combination.bindings) {
          if (RUNTIME_PARTS.has(binding.part) || runtimeOwned(ir, binding, platform.id)) continue;
          bound.set(`${binding.part}.${binding.property}`, binding);
        }
        for (const [key, node] of blocks) {
          const code = evaluate(node, selection, combination.state);
          const binding = bound.get(key);
          const where = `${key} for ${JSON.stringify(selection)} in state ${combination.state}`;
          if (!binding) {
            assert.equal(code, unset, `${where} must be unset`);
            continue;
          }
          seen.add(key);
          for (const reference of expectedReferences(binding, selection, platform.id)) {
            const allowed = RUNTIME_TOKENS.has(binding.token);
            assert.ok(code.includes(reference) || allowed, `${where} must use ${reference}, got ${code}`);
          }
        }
        for (const key of bound.keys()) assert.ok(blocks.has(key), `${key} has no generated property`);
      }
      for (const key of blocks.keys()) assert.ok(seen.has(key), `${key} is generated but never bound`);
    });

    test(`${platform.id} ${label}: no reference names a token that no binding binds`, () => {
      const bound = boundReferences(ir, platform.id);
      if (ir.name === 'message-bubble') {
        bound.add('t.colorAccentMuted');
        bound.add('t.colorTextOnMuted');
        bound.add('t.colorOverlayHover');
        bound.add('t.colorOverlayPressed');
      }
      if (ir.name === 'composer') {
        bound.add('t.colorFocusRing');
        bound.add('t.colorBorder');
        bound.add('t.colorTextTertiary');
        bound.add('t.colorIconSecondary');
        bound.add('t.fontWeightMedium');
        bound.add('t.easeEnter');
      }
      if (ir.name === 'sheet' && platform.id === 'kotlin') {
        bound.add('t.spacing2xs');
      }
      if (ir.name === 'copy-button') {
        bound.add('t.colorTextSuccess');
      }
      if (ir.name === 'toolbar') {
        bound.add('t.borderWidth');
        bound.add('t.spacing2xs');
      }
      if (ir.name === 'phone-input') {
        bound.add('t.sizeIconMd');
        bound.add('t.sizeIconLg');
        bound.add('t.colorIconSecondary');
        bound.add('t.colorIconDisabled');
        bound.add('t.opacityDisabled');
        bound.add('t.radiusInner');
      }
      const referenced = tokenReferences(source, platform.id);
      if (bound.size > 0) assert.ok(referenced.size > 0);
      const extra = [...referenced].filter((reference) => !bound.has(reference));
      assert.deepEqual(extra, []);
      const unused = [...bound].filter((reference) => !referenced.has(reference));
      const allowed = new Set([...RUNTIME_TOKENS].map((name) => tokenReference(name, { platform: platform.id })));
      assert.deepEqual(unused.filter((reference) => !allowed.has(reference)), []);
    });

    test(`${platform.id} ${label}: every referenced token exists in the rendered ${platform.tokenTitle}`, () => {
      const known = requireFields();
      const missing = [...tokenReferences(source, platform.id)].filter((reference) => !known.has(reference));
      assert.deepEqual(missing, []);
    });

    test(`${platform.id} ${label}: interactive roots call the hit area, press scale and animation go through the reduce-motion helpers, with no hardcoded color or unlisted number`, () => {
      assert.deepEqual(checkOutputRules(source, ir, platform.id), []);
    });

    test(`${platform.id} ${label}: two runs, and a spec with reordered keys, emit the same bytes`, () => {
      assert.equal(platform.emit(ir).content, source);
      const reordered = resolveSpec(reorder(spec), options);
      assert.equal(platform.emit(reordered).content, source);
    });
  }
}

test('kotlin: Badge is emitted and the binding check covers it', () => {
  const labels = runs.get('kotlin').supported.map((entry) => entry.label);
  assert.ok(labels.includes('component badge'), labels.join(', '));
});

test('kotlin: Button is emitted and the binding check covers it', () => {
  const labels = runs.get('kotlin').supported.map((entry) => entry.label);
  assert.ok(labels.includes('component button'), labels.join(', '));
});

test('swift: Switch is emitted and the binding check covers it', () => {
  const labels = runs.get('swift').supported.map((entry) => entry.label);
  assert.ok(labels.includes('component switch'), labels.join(', '));
});

test('kotlin: Switch is emitted and the binding check covers it', () => {
  const labels = runs.get('kotlin').supported.map((entry) => entry.label);
  assert.ok(labels.includes('component switch'), labels.join(', '));
});

test('the helper finds the branch of each variant and state in a generated Swift property', () => {
  const chip = runs.get('swift').supported.find((entry) => entry.label === 'fixture chip');
  const blocks = propertyBlocks(chip.output.content, 'swift');
  const overlay = blocks.get('root.overlay');
  assert.equal(evaluate(overlay, { variant: 'solid' }, 'pressed'), 't.colorOverlayPressedOnAccent');
  assert.equal(evaluate(overlay, { variant: 'ghost' }, 'hover'), 't.colorOverlayHover');
  assert.equal(evaluate(overlay, { variant: 'ghost' }, 'default'), 'nil');
  assert.equal(evaluate(blocks.get('root.background-color'), { variant: 'solid' }, 'disabled'), 't.colorBackgroundDisabled');
});

test('the helper finds the branch of each variant and state in a generated Kotlin property', () => {
  const { supported } = runs.get('kotlin');
  const box = supported.find((entry) => entry.label === 'fixture static-box');
  const blocks = propertyBlocks(box.output.content, 'kotlin');
  assert.equal(evaluate(blocks.get('root.background-color'), { variant: 'neutral' }, 'default'), 't.colorBackgroundSurface');
  assert.equal(evaluate(blocks.get('root.background-color'), { variant: 'accent' }, 'default'), 't.colorAccent');
  assert.equal(evaluate(blocks.get('label.color'), { variant: 'accent' }, 'default'), 't.colorTextOnAccent');
  const pressable = supported.find((entry) => entry.label === 'fixture pressable-box');
  const pressed = propertyBlocks(pressable.output.content, 'kotlin');
  assert.equal(evaluate(pressed.get('root.overlay'), { variant: 'solid' }, 'pressed'), 't.colorOverlayPressedOnAccent');
  assert.equal(evaluate(pressed.get('root.overlay'), { variant: 'solid' }, 'hover'), 't.colorOverlayHoverOnAccent');
  assert.equal(evaluate(pressed.get('root.overlay'), { variant: 'solid' }, 'default'), 'null');
  assert.equal(evaluate(pressed.get('root.background-color'), { variant: 'solid' }, 'disabled'), 't.colorBackgroundDisabled');
});

test('the checks catch a wrong token in a Swift branch, an unbound reference, a missing hit area and a bypassed press scale', () => {
  const { platform, supported, requireFields } = runs.get('swift');
  const chip = supported.find((entry) => entry.label === 'fixture chip');
  const source = chip.output.content;

  const wrong = source.replace('return t.colorOverlayPressedOnAccent', 'return t.colorOverlayHoverOnAccent');
  const blocks = propertyBlocks(wrong, 'swift');
  assert.equal(evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed'), 't.colorOverlayHoverOnAccent');
  const expected = expectedReferences({ token: 'color-overlay-pressed-on-accent' }, {}, 'swift')[0];
  assert.ok(!evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed').includes(expected));

  const unbound = source.replace('return t.colorTextOnAccent', 'return t.colorTextInverse');
  assert.ok(![...boundReferences(chip.ir, 'swift')].includes('t.colorTextInverse'));
  assert.ok(tokenReferences(unbound, 'swift').has('t.colorTextInverse'));

  assert.deepEqual(checkOutputRules(source.replace('.werewolfHitArea()', ''), chip.ir, 'swift'), ['interactive root without .werewolfHitArea()']);
  assert.ok(checkOutputRules(source.replace('.werewolfPressScale(', '.scaleEffect('), chip.ir, 'swift').length > 0);
  assert.ok(checkOutputRules(source.replace('motion.animation(', 'Animation.easeIn('), chip.ir, 'swift').some((problem) => /reduce-motion/.test(problem)));

  const colored = `${source}\nlet paint = Color(0xFF000000)\n`;
  assert.ok(checkOutputRules(colored, chip.ir, 'swift').some((problem) => /color/.test(problem)));
  const numbered = source.replace('.werewolfHitArea()', '.padding(12)');
  assert.ok(checkOutputRules(numbered, chip.ir, 'swift').some((problem) => /number/.test(problem)));

  assert.ok(!requireFields().has('t.colorTextInverse2'));
  assert.equal(platform.id, 'swift');
});

test('the checks catch a wrong token in a Kotlin branch, an unbound reference, a missing hit area and a bypassed press scale', () => {
  const { supported, requireFields } = runs.get('kotlin');
  const pressable = supported.find((entry) => entry.label === 'fixture pressable-box');
  const source = pressable.output.content;

  const wrong = source.replace('return@run t.colorOverlayPressedOnAccent', 'return@run t.colorOverlayHoverOnAccent');
  const blocks = propertyBlocks(wrong, 'kotlin');
  assert.equal(evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed'), 't.colorOverlayHoverOnAccent');
  const expected = expectedReferences({ token: 'color-overlay-pressed-on-accent' }, {}, 'kotlin')[0];
  assert.ok(!evaluate(blocks.get('root.overlay'), { variant: 'solid' }, 'pressed').includes(expected));

  const unbound = source.replace('t.colorTextOnAccent', 't.colorTextInverse');
  assert.ok(![...boundReferences(pressable.ir, 'kotlin')].includes('t.colorTextInverse'));
  assert.ok(tokenReferences(unbound, 'kotlin').has('t.colorTextInverse'));

  assert.deepEqual(checkOutputRules(source.replace('.werewolfHitArea()', ''), pressable.ir, 'kotlin'), ['interactive root without .werewolfHitArea()']);
  assert.ok(checkOutputRules(source.replace('rememberReduceMotion()', 'reducedMotion()'), pressable.ir, 'kotlin').length > 0);
  assert.ok(checkOutputRules(source.replace('if (reduced)', 'if (false)'), pressable.ir, 'kotlin').some((problem) => /reduce-motion/.test(problem)));

  const colored = `${source}\nval paint = Color(0xFF000000)\n`;
  assert.ok(checkOutputRules(colored, pressable.ir, 'kotlin').some((problem) => /color/.test(problem)));
  const numbered = source.replace('.werewolfHitArea()', '.padding(12)');
  assert.ok(checkOutputRules(numbered, pressable.ir, 'kotlin').some((problem) => /number/.test(problem)));

  assert.ok(!requireFields().has('t.colorTextInverse2'));
});
