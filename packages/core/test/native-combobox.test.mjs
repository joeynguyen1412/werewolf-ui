import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/combobox.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swift = emitSwift(ir, { version: VERSION }).content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;
const code = (text) => text.replace(/\/\/.*$/gm, '');

test('the Combobox spec passes native checks and is stable on both platforms', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['sheet', 'list', 'input', 'empty-state']);
  assert.deepEqual(kotlinFile.warnings, []);
});

test('the deferred list and native-only props match the pickers addendum', () => {
  const { deferred } = spec.native;
  for (const name of ['name', 'defaultValue']) assert.ok(deferred.props.includes(name), name);
  assert.deepEqual(spec.props.name.platforms, ['web']);
  for (const name of ['leadingIcon', 'options', 'sheetTitle', 'sheetSize', 'query', 'onQueryChange']) {
    assert.deepEqual(spec.props[name].platforms, ['ios', 'android'], name);
  }
  assert.equal(spec.props.sheetTitle.required, true);
  assert.equal(spec.props.emptyText.required, true);
  assert.equal(spec.props.sheetSize.default, 'lg');
});

test('the trigger has the hit area, placeholder state, and Combobox field tokens', () => {
  for (const [name, text] of [['swift', swift], ['kotlin', kotlin]]) {
    assert.match(text, /\.werewolfHitArea\(\)/, name);
    assert.match(text, /state=placeholder/, name);
    for (const token of ['colorBackgroundRaised', 'colorBorderStrong', 'radiusElement', 'fontSizeInput', 'colorBorderDanger', 'colorTextDisabled', 'colorTextSecondary', 'colorIconSecondary', 'sizeElementMd', 'sizeElementXl']) {
      assert.match(text, new RegExp(`\\b${token}\\b`), `${name} ${token}`);
    }
  }
  assert.match(swift, /werewolfIcons\.chevronDown/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.chevronDown/);
});

test('opening presents a lg sheet by default with a clearable search Input, grouped List, and EmptyState', () => {
  assert.match(swift, /sheetSize: WerewolfComboboxSheetSize = \.lg/);
  assert.match(swift, /WerewolfSheet\(isPresented: openBinding, title: sheetTitle, size: sheetSizeValue\)/);
  assert.match(swift, /WerewolfInput\(value: activeQuery, onValueChange: \{ setQuery\(\$0\) \}, placeholder: placeholder, clearable: true/);
  assert.match(swift, /WerewolfEmptyState\(title: AnyView\(Text\(emptyText\)\)\)/);
  assert.match(swift, /WerewolfList\(label: sheetTitle, variant: \.grouped\)/);

  assert.match(kotlin, /sheetSize: WerewolfComboboxSheetSize = WerewolfComboboxSheetSize\.Lg/);
  assert.match(kotlin, /WerewolfSheet\(\s*open = isOpen,\s*onOpenChange = \{ setOpen\(it\) \},\s*title = sheetTitle,/);
  assert.match(kotlin, /WerewolfInput\(/);
  assert.match(kotlin, /clearable = true/);
  assert.match(kotlin, /WerewolfEmptyState\(/);
  assert.match(kotlin, /WerewolfList\(label = sheetTitle, variant = WerewolfListVariant\.Grouped\)/);
});

test('filtering defaults to local case-insensitive substring match and yields to app-owned query when onQueryChange is set', () => {
  assert.match(swift, /if onQueryChange != nil \|\| activeQuery\.isEmpty \{ return options \}/);
  assert.match(swift, /options\.filter \{ \$0\.label\.localizedCaseInsensitiveContains\(activeQuery\) \}/);
  assert.match(kotlin, /if \(onQueryChange != null \|\| activeQuery\.isEmpty\(\)\) options else options\.filter \{ it\.label\.contains\(activeQuery, ignoreCase = true\) \}/);
});

test('choosing an option calls onValueChange, closes the sheet, and disabled options cannot be picked', () => {
  assert.match(swift, /onValueChange\(option\.value\)\n\s+setOpen\(false\)/);
  assert.match(swift, /\.disabled\(option\.disabled\)/);
  assert.match(kotlin, /onValueChange\(option\.value\)\n\s+setOpen\(false\)/);
  assert.match(kotlin, /enabled = !option\.disabled/);
});

test('heights are minimums only and no system list or compose material library is used', () => {
  assert.doesNotMatch(code(swift).replace(/applying\(\w*Height\)[^\n]*/g, ''), /\.frame\(height: t\./);
  assert.doesNotMatch(code(kotlin), /Modifier\.height\(t\.sizeElement/);
  for (const text of [swift, kotlin]) {
    assert.doesNotMatch(code(text), /searchable|LazyColumn|LazyVStack|androidx\.compose\.material/);
  }
});

test('both outputs follow the generated output rules', () => {
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
});

test('Android picker trigger is a dropdown to TalkBack', () => {
  const golden = readFileSync(new URL('./golden/android/WerewolfCombobox.kt', import.meta.url), 'utf8');
  assert.equal((golden.match(/\.semantics \{ role = Role\.DropdownList \}/g) ?? []).length, 1);
});
