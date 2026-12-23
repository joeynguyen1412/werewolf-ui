import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const readRuntime = (name) => readFileSync(new URL(`../src/native/runtime/ios/${name}.swift`, import.meta.url), 'utf8');

function emit(name) {
  const spec = JSON.parse(readFileSync(new URL(`../../../components/${name}.spec.json`, import.meta.url), 'utf8'));
  const ir = resolveSpec(spec, { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens });
  return emitSwift(ir, { version: '0.0.0-test' }).content;
}

function structBody(source, name) {
  const start = source.indexOf(`struct ${name}`);
  assert.notEqual(start, -1, `${name} should exist`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(open, i + 1);
    }
  }
  throw new Error(`unclosed struct ${name}`);
}

test('iOS hit area modifiers use background instead of overlay so they never steal touches from buttons', () => {
  const modifiers = readRuntime('WerewolfModifiers');
  for (const name of ['WerewolfHitAreaModifier', 'WerewolfDirectionalHitAreaModifier']) {
    const body = structBody(modifiers, name);
    assert.doesNotMatch(body, /\.overlay\s*\(/, `${name} must not place a clear layer in an overlay`);
    assert.match(body, /\.background\s*\(/, `${name} places the hit area in a background`);
    assert.match(body, /\.contentShape\(Rectangle\(\)\)/, `${name} keeps the hit target shape`);
  }

  const layers = readRuntime('WerewolfLayers');
  const closeButton = structBody(layers, 'WerewolfSheetCloseButton');
  const hitAreaIdx = closeButton.indexOf('.werewolfHitArea()');
  const styleIdx = closeButton.indexOf('.buttonStyle(.plain)');
  assert.ok(hitAreaIdx > -1 && styleIdx > -1 && hitAreaIdx < styleIdx, 'WerewolfSheetCloseButton applies werewolfHitArea inside the Button label');
  assert.doesNotMatch(closeButton, /\.padding\([^)]*-max\(/, 'WerewolfSheetCloseButton does not apply stale negative hit-area padding');

  const systemSheet = structBody(layers, 'WerewolfSystemSheet');
  assert.match(
    systemSheet,
    /surface\(\)\n\s+\.accessibilityElement\(children: \.contain\)\n\s+\.accessibilityLabel\(title\)/,
    'WerewolfSystemSheet scopes its accessibility label with children: .contain so controls inside keep their own labels',
  );

  const listSwift = emit('list');
  const listStyle = structBody(listSwift, 'WerewolfListItemButtonStyle');
  assert.match(listStyle, /\.werewolfHitArea\(\)/, 'WerewolfListItemButtonStyle applies werewolfHitArea inside the Button');

  const bottomNavSwift = emit('bottom-nav');
  const bottomNavStyle = structBody(bottomNavSwift, 'WerewolfBottomNavItemButtonStyle');
  assert.match(bottomNavStyle, /\.werewolfHitArea\(\)/, 'WerewolfBottomNavItemButtonStyle applies werewolfHitArea inside the Button');

  assert.doesNotMatch(modifiers, /sizeTargetMin\s*-/, 'WerewolfModifiers has no stale negative hit-area padding');
  assert.doesNotMatch(readRuntime('WerewolfToaster'), /sizeTargetMin\s*-/, 'WerewolfToaster has no stale negative hit-area padding');
  assert.doesNotMatch(readRuntime('WerewolfSortableListRuntime'), /sizeTargetMin\s*-/, 'WerewolfSortableListRuntime has no stale negative hit-area padding');
  for (const name of ['toast', 'code-block', 'checklist', 'list']) {
    const swift = emit(name);
    assert.doesNotMatch(swift, /sizeTargetMin\s*-|werewolfCompactVerticalHitArea|werewolfCompactCheckbox/, `${name} has no stale negative hit-area padding`);
  }
});

test('iOS focus-bearing and text-field components never wrap shadows in .applying or AnyView', () => {
  const modifiers = readRuntime('WerewolfModifiers');
  const outerStart = modifiers.indexOf('public func werewolfOuterShadows');
  const outerEnd = modifiers.indexOf('public func werewolfHitArea', outerStart);
  assert.ok(outerStart > -1 && outerEnd > outerStart);
  const outerFn = modifiers.slice(outerStart, outerEnd);
  assert.doesNotMatch(outerFn, /AnyView\(/, 'werewolfOuterShadows keeps one stable view type');
  const outerModifier = structBody(modifiers, 'WerewolfOuterShadowsModifier');
  assert.doesNotMatch(outerModifier, /AnyView\(/, 'WerewolfOuterShadowsModifier keeps one stable view type');

  const focusComponents = [
    'input',
    'textarea',
    'number-input',
    'combobox',
    'tokenizer',
    'otp-input',
    'composer',
    'select',
    'date-picker',
    'time-picker',
    'color-picker',
  ];
  for (const name of focusComponents) {
    const swift = emit(name);
    assert.doesNotMatch(swift, /\.applying\([^)]*\)\s*\{\s*\$0\.werewolfInsetShadow\(/, `${name}: inset shadow must not branch through .applying`);
    assert.doesNotMatch(swift, /\.applying\([^)]*\)\s*\{\s*\$0\.applyingShadows\(/, `${name}: outer shadow must not branch through .applying`);
    if (swift.includes('func applyingShadows(')) {
      const helperStart = swift.indexOf('func applyingShadows(');
      const helperEnd = swift.indexOf('}', helperStart);
      assert.doesNotMatch(swift.slice(helperStart, helperEnd), /AnyView\(/, `${name}: applyingShadows must not switch view identity via AnyView`);
    }
  }
});

test('iOS present components attach werewolfPresent to a zero-size clear base instead of EmptyView', () => {
  for (const name of ['sheet', 'dialog', 'alert-dialog']) {
    const swift = emit(name);
    assert.doesNotMatch(swift, /EmptyView\(\)\s*\.werewolfPresent\(/, `${name}: must not attach werewolfPresent to EmptyView`);
    assert.match(
      swift,
      /Color\.clear\n\s+\.frame\(width: 0, height: 0\)\n\s+\.allowsHitTesting\(false\)\n\s+\.accessibilityHidden\(true\)\n\s+\.werewolfPresent\(/,
      `${name}: uses a zero-size non-interactive hidden Color.clear base`,
    );
  }
});
