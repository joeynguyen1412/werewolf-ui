import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/checklist.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

test('the Checklist spec passes the native completeness checks, is stable on both platforms and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, [
    'items',
    'value',
    'defaultValue',
    'onValueChange',
    'progressText',
    'headingLevel',
    'labels',
  ]);
  assert.deepEqual(spec.behavior.progress, { value: 'completedCount', max: 'totalCount' });
});

test('one file holds the container and the item, named by the public types', () => {
  const ir = resolveSpec(spec, options);
  const swiftFile = emitSwift(ir, { version: VERSION });
  const swift = swiftFile.content;
  const kotlinFile = emitKotlin(ir, { version: VERSION });
  const kotlin = kotlinFile.content;

  assert.equal(swiftFile.path, 'WerewolfChecklist.swift');
  assert.match(swift, /public struct WerewolfChecklist<TitleContent: View, ItemsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfChecklistItem<LabelContent: View>: View \{/);

  assert.equal(kotlinFile.path, 'android/WerewolfChecklist.kt');
  assert.deepEqual(kotlinFile.warnings, []);
  assert.match(kotlin, /fun WerewolfChecklist\(/);
  assert.match(kotlin, /fun WerewolfChecklistItem\(/);
});

test('readOnly is inherited from WerewolfChecklist to WerewolfChecklistItem', () => {
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;

  assert.match(swift, /WerewolfChecklistInherited\(readOnly: readOnly\)/);
  assert.match(swift, /@Environment\(\\\.werewolfChecklistInherited\) private var inherited/);
  const swiftItemInit = swift.slice(swift.indexOf('public struct WerewolfChecklistItem'), swift.indexOf('public var body: some View', swift.indexOf('public struct WerewolfChecklistItem')));
  assert.doesNotMatch(swiftItemInit, /\breadOnly:/);

  assert.match(kotlin, /WerewolfChecklistInherited\(readOnly = readOnly\)/);
  assert.match(kotlin, /val readOnly = LocalWerewolfChecklistInherited\.current\.readOnly/);
  const kotlinItemSig = kotlin.slice(kotlin.indexOf('fun WerewolfChecklistItem('), kotlin.indexOf(') {', kotlin.indexOf('fun WerewolfChecklistItem(')));
  assert.doesNotMatch(kotlinItemSig, /\breadOnly:/);
});

test('container renders header, optional progress bar with formatted progressLabel, and items without collapsing accessibility', () => {
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;

  assert.match(swift, /if showProgress && totalCount > 0 \{[\s\S]*WerewolfProgress\(/);
  assert.match(swift, /size: \.sm/);
  assert.match(swift, /\.accessibilityElement\(children: \.contain\)/);
  assert.doesNotMatch(swift, /WerewolfChecklist[\s\S]*\.accessibilityElement\(children: \.combine\)[\s\S]*items/);

  assert.match(kotlin, /if \(showProgress && totalCount > 0\) \{\n\s+WerewolfProgress\(/);
  assert.match(kotlin, /WerewolfProgressSize\.Sm/);
});

test('item renders WerewolfCheckbox when interactive, circleDashed or check in success circle when readOnly, divider when not first, and action only while open', () => {
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;

  assert.match(swift, /if !first \{[\s\S]*itemBorderColor/);
  assert.match(swift, /if inherited\.readOnly \{/);
  assert.match(swift, /werewolfIcons\.circleDashed/);
  assert.match(swift, /werewolfIcons\.circleCheckFilled/);
  assert.match(swift, /colorTextSuccess/);
  assert.match(swift, /WerewolfCheckbox\(checked: checked, onCheckedChange:/);
  assert.match(swift, /if let action, !checked \{/);

  assert.match(kotlin, /if \(!first\) \{\n\s+Box\([\s\S]*?itemBorderColor/);
  assert.match(kotlin, /if \(readOnly\) \{/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.circleDashed/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.circleCheckFilled/);
  assert.match(kotlin, /t\.colorTextSuccess/);
  assert.match(kotlin, /WerewolfCheckbox\(checked = checked, onCheckedChange =/);
  assert.match(kotlin, /if \(action != null && !checked\) \{/);
});

test('token bindings from checklist.spec.json appear in both outputs', () => {
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;

  for (const token of ['spacingLg', 'spacingMd', 'fontSizeMd', 'fontSizeSm', 'fontWeightMedium', 'colorTextPrimary', 'colorTextSecondary', 'colorBorder', 'borderWidth', 'colorIconSecondary', 'colorTextSuccess', 'durationFast', 'easeStandard']) {
    assert.ok(swift.includes(`t.${token}`), `Swift missing t.${token}`);
    assert.ok(kotlin.includes(`t.${token}`), `Kotlin missing t.${token}`);
  }
});

test('both outputs follow the generated output rules and are deterministic', () => {
  const ir = resolveSpec(spec, options);
  const swift = emitSwift(ir, { version: VERSION }).content;
  const kotlin = emitKotlin(ir, { version: VERSION }).content;

  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
  assert.equal(emitSwift(ir, { version: VERSION }).content, swift);
  assert.equal(emitKotlin(ir, { version: VERSION }).content, kotlin);
});
