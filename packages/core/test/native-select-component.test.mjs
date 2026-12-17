import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/select.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swift = emitSwift(ir, { version: VERSION }).content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;
const code = (text) => text.replace(/\/\/.*$/gm, '');

test('the Select spec passes the native checks and is stable on both platforms', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['sheet', 'list']);
  assert.deepEqual(kotlinFile.warnings, []);
});

test('the deferred list is the one the overlay addendum names', () => {
  const { deferred } = spec.native;
  for (const name of ['position', 'side', 'align', 'name', 'required', 'dir']) assert.ok(deferred.props.includes(name), name);
  assert.ok(deferred.keyboard.includes('A to Z'));
  for (const name of ['position', 'side', 'align', 'name', 'required', 'dir']) assert.deepEqual(spec.props[name].platforms, ['web'], name);
  for (const name of ['options', 'sheetTitle', 'sheetSize']) assert.deepEqual(spec.props[name].platforms, ['ios', 'android'], name);
  assert.equal(spec.props.sheetTitle.required, true);
  assert.equal(spec.props.sheetSize.default, 'sm');
});

test('the trigger has the hit area and the Input tokens', () => {
  for (const [name, text] of [['swift', swift], ['kotlin', kotlin]]) {
    assert.match(text, /\.werewolfHitArea\(\)/, name);
    for (const token of ['colorBackgroundRaised', 'colorBorderStrong', 'radiusElement', 'fontSizeInput', 'colorBorderDanger', 'colorTextDisabled', 'colorTextSecondary', 'colorIconSecondary', 'sizeElementMd', 'sizeElementXl']) {
      assert.match(text, new RegExp(`\\b${token}\\b`), `${name} ${token}`);
    }
  }
  assert.match(swift, /werewolfIcons\.chevronDown/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.chevronDown/);
});

test('opening presents a sheet named by sheetTitle, and the Sheet size follows sheetSize', () => {
  assert.match(swift, /WerewolfSheet\(isPresented: [^,]+, title: sheetTitle, size: /);
  assert.match(swift, /public enum WerewolfSelectSheetSize/);
  assert.match(swift, /sheetSize: WerewolfSelectSheetSize = \.sm/);
  assert.match(kotlin, /WerewolfSheet\(\s*open = [^,]+,\s*onOpenChange = [^,]+,\s*title = sheetTitle,/);
  assert.match(kotlin, /enum class WerewolfSelectSheetSize/);
  assert.match(kotlin, /sheetSize: WerewolfSelectSheetSize = WerewolfSelectSheetSize\.Sm/);
});

test('options are grouped WerewolfListItems, the picked one is selected and carries the check', () => {
  assert.match(swift, /WerewolfList\(label: sheetTitle, variant: \.grouped\)/);
  assert.match(swift, /WerewolfListItem\(/);
  assert.match(swift, /selected: option\.value == value/);
  assert.match(kotlin, /WerewolfList\(label = sheetTitle, variant = WerewolfListVariant\.Grouped\)/);
  assert.match(kotlin, /WerewolfListItem\(/);
  assert.match(kotlin, /selected = option\.value == value/);
  assert.match(swift, /werewolfIcons\.check/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.check/);
});

test('choosing an option calls onValueChange and closes the sheet; disabled does not open', () => {
  assert.match(swift, /onValueChange\(option\.value\)\n\s+setOpen\(false\)/);
  assert.match(kotlin, /onValueChange\(option\.value\)\n\s+setOpen\(false\)/);
  assert.match(swift, /guard isEnabled/);
  assert.match(kotlin, /enabled = enabled/);
  assert.match(kotlin, /if \(!enabled && next\) return/);
});

test('heights are minimums only: nothing fixes the height of a row or the list', () => {
  assert.doesNotMatch(code(swift).replace(/applying\(\w*Height\)[^\n]*/g, ''), /\.frame\(height: t\./);
  assert.doesNotMatch(code(kotlin), /Modifier\.height\(t\.sizeElement/);
});

test('no search field in v1 and no system list or compose component library', () => {
  for (const text of [swift, kotlin]) {
    assert.doesNotMatch(code(text), /searchable|WerewolfInput\(|LazyColumn|LazyVStack|androidx\.compose\.material/);
  }
});

test('both outputs follow the generated output rules', () => {
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
});

test('Android picker trigger is a dropdown to TalkBack', () => {
  const golden = readFileSync(new URL('./golden/android/WerewolfSelect.kt', import.meta.url), 'utf8');
  assert.equal((golden.match(/\.semantics \{ role = Role\.DropdownList \}/g) ?? []).length, 1);
});
