import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
import { resolveTheme } from '@werewolf-ui/tokens/resolve';
import { validateSeed } from '../src/theme.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';

const REPO = new URL('../../../', import.meta.url);
const RUNTIME_IOS = new URL('../src/native/runtime/ios/', import.meta.url);
const RUNTIME_ANDROID = new URL('../src/native/runtime/android/', import.meta.url);

const schema = JSON.parse(readFileSync(new URL('components/spec.schema.json', REPO), 'utf8'));
const validateSchema = new Ajv({ strict: false }).compile(schema);
const bindingProperties = JSON.parse(readFileSync(new URL('components/binding-properties.json', REPO), 'utf8'));
const alias = JSON.parse(readFileSync(new URL('tokens/alias.json', REPO), 'utf8'));
const seed = JSON.parse(readFileSync(new URL('tokens/seed.json', REPO), 'utf8'));
const choices = Object.fromEntries(Object.entries(seed.seed).map(([field, token]) => [field, token.$value]));
const { dark, light, touch } = resolveTheme(validateSeed(choices, choices), alias);
const options = { bindingProperties, tokens: { alias, defaults: { dark, light, touch } } };

const GROUP1_SPECS = ['collapsible', 'copy-button', 'tool-call', 'citation', 'toolbar'];
const GROUP1_RUNTIMES = [
  'WerewolfCollapsibleRuntime',
  'WerewolfCopyButtonRuntime',
  'WerewolfToolCallRuntime',
  'WerewolfCitationRuntime',
];

function readSpec(name) {
  return JSON.parse(readFileSync(new URL(`components/${name}.spec.json`, REPO), 'utf8'));
}

function balanced(code) {
  const stripped = code.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of stripped) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (pairs[ch] && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}

for (const name of GROUP1_SPECS) {
  test(`${name}.spec.json passes JSON Schema, checkNativeSpec, and resolveSpec with stable iOS and Android status`, () => {
    const spec = readSpec(name);
    assert.equal(validateSchema(spec), true, `${name} schema errors: ${JSON.stringify(validateSchema.errors)}`);
    checkNativeSpec(spec, options);
    const ir = resolveSpec(spec, options);

    assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
    assert.equal(ir.name, name);
    assert.ok(ir.structure?.root, `${name} must have structure.root`);
    assert.ok(ir.combinations.length > 0, `${name} must resolve combinations`);

    const webTitles = spec.examples.map((ex) => ex.title);
    const nativeTitles = spec.native.examples.map((ex) => ex.title);
    assert.deepEqual(nativeTitles, webTitles, `${name} native example titles must match web titles`);
    for (const example of spec.native.examples) {
      assert.ok(typeof example.swift === 'string' && example.swift.length > 0, `${name} example "${example.title}" needs Swift`);
      assert.ok(typeof example.kotlin === 'string' && example.kotlin.length > 0, `${name} example "${example.title}" needs Kotlin`);
    }
  });
}

test('Group-1 specs declare exact requires, parts, and deferred contracts', () => {
  const collapsible = readSpec('collapsible');
  assert.deepEqual(collapsible.native.deferred, {
    components: ['CollapsibleTrigger', 'CollapsibleContent'],
    keyboard: ['Tab', 'Space, Enter'],
  });

  const copyButton = readSpec('copy-button');
  assert.deepEqual(copyButton.native.deferred, {
    keyboard: ['Tab', 'Enter, Space'],
  });

  const toolCall = readSpec('tool-call');
  assert.deepEqual(toolCall.native.deferred, {
    keyboard: ['Tab', 'Enter, Space'],
  });

  const citation = readSpec('citation');
  assert.deepEqual(citation.native.requires, ['popover']);
  assert.deepEqual(citation.native.deferred, {
    keyboard: ['Enter, Space', 'Tab', 'Escape'],
  });

  const toolbar = readSpec('toolbar');
  assert.deepEqual(toolbar.native.parts, ['group', 'separator']);
  assert.deepEqual(toolbar.native.deferred, {
    props: ['loop', 'dir'],
    keyboard: ['Tab', 'ArrowLeft, ArrowRight', 'ArrowUp, ArrowDown', 'Home, End', 'Space, Enter'],
  });
});

for (const name of GROUP1_RUNTIMES) {
  test(`iOS runtime ${name}.swift meets formatting, import, token, and a11y invariants`, () => {
    const code = readFileSync(new URL(`${name}.swift`, RUNTIME_IOS), 'utf8');
    assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'));
    assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'), 'single trailing newline');
    assert.ok(!/[ \t]+$/m.test(code), 'no trailing whitespace');
    assert.ok(balanced(code), 'balanced delimiters');
    assert.ok(!/\bTODO\b|\bFIXME\b/.test(code), 'no TODO/FIXME');
    assert.ok(!code.includes('\u2014'), 'no em dash');
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code), 'no hardcoded colors');
    assert.doesNotMatch(code, /\.focusable\(/, 'no .focusable() on SwiftUI buttons');
    assert.doesNotMatch(code, /\.dynamicTypeSize\(/, 'no iOS 17 only dynamicTypeSize');
    assert.match(code, /WerewolfRoundedRectangle\(/, 'uses WerewolfRoundedRectangle');
    assert.match(code, /\.werewolfHitArea\(\)/, 'uses werewolfHitArea()');

    const imports = [...code.matchAll(/^import (\w+)/gm)].map((m) => m[1]);
    assert.deepEqual(
      imports.filter((i) => !['SwiftUI', 'UIKit', 'Accessibility', 'Foundation'].includes(i)),
      [],
      'only allowed iOS imports',
    );
  });

  test(`Android runtime ${name}.kt meets formatting, import, token, and a11y invariants`, () => {
    const code = readFileSync(new URL(`${name}.kt`, RUNTIME_ANDROID), 'utf8');
    assert.ok(code.startsWith('// Werewolf native runtime. Hand-written, independent of the seed.'));
    assert.ok(code.endsWith('\n') && !code.endsWith('\n\n'), 'single trailing newline');
    assert.ok(!/[ \t]+$/m.test(code), 'no trailing whitespace');
    assert.ok(balanced(code), 'balanced delimiters');
    assert.ok(!/\bTODO\b|\bFIXME\b/.test(code), 'no TODO/FIXME');
    assert.ok(!code.includes('\u2014'), 'no em dash');
    assert.ok(!/Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}/.test(code), 'no hardcoded colors');
    assert.doesNotMatch(code, /androidx\.compose\.material/, 'no component library');
    assert.doesNotMatch(code, /@OptIn|Experimental/, 'no experimental Compose APIs');
    assert.doesNotMatch(code, /RoundedCornerShape/, 'uses werewolfCornerShape');
    assert.doesNotMatch(code, /java\.net\.URI/, 'must use android.net.Uri instead of java.net.URI');
    assert.doesNotMatch(code, /\.focusable\(/, 'no .focusable() on Compose clickables');
    assert.match(code, /werewolfCornerShape\(/, 'uses werewolfCornerShape');
    assert.match(code, /\.werewolfHitArea\(\)/, 'uses werewolfHitArea()');

    const allowed = /^(androidx\.compose\.(ui|foundation|animation|runtime)(\.|$)|android\.|java\.(util|text)\.|kotlin\.|kotlinx\.coroutines\.|dev\.werewolfui\.tokens\.)/;
    const imports = [...code.matchAll(/^import ([\w.]+)/gm)].map((m) => m[1]);
    assert.deepEqual(
      imports.filter((i) => !allowed.test(i)),
      [],
      'only allowed Android imports (and no dev.werewolfui.* component imports)',
    );

    for (const match of code.matchAll(/\.semantics(?:\([^)]*\))?\s*\{[^}]*\}/g)) {
      assert.ok(!match[0].includes('LocalWerewolfStrings.current'), 'LocalWerewolfStrings.current must be read outside semantics {}');
    }
  });
}

test('Group-1 runtimes implement component-specific behavior invariants', () => {
  const collapsibleIos = readFileSync(new URL('WerewolfCollapsibleRuntime.swift', RUNTIME_IOS), 'utf8');
  const collapsibleAndroid = readFileSync(new URL('WerewolfCollapsibleRuntime.kt', RUNTIME_ANDROID), 'utf8');
  assert.doesNotMatch(collapsibleIos, /\.isHeader/, 'Collapsible trigger is not a heading on iOS');
  assert.doesNotMatch(collapsibleAndroid, /\bheading\(\)/, 'Collapsible trigger is not a heading on Android');
  assert.match(collapsibleIos, /strings\.expanded/);
  assert.match(collapsibleAndroid, /strings\.expanded/);

  const copyIos = readFileSync(new URL('WerewolfCopyButtonRuntime.swift', RUNTIME_IOS), 'utf8');
  const copyAndroid = readFileSync(new URL('WerewolfCopyButtonRuntime.kt', RUNTIME_ANDROID), 'utf8');
  assert.match(copyIos, /UIPasteboard\.general\.string/);
  assert.match(copyIos, /UIAccessibility\.post\(notification: \.announcement/);
  assert.match(copyIos, /werewolfSeatBackground\(shape, color: bgColor, seated: seated/);
  assert.match(copyAndroid, /ClipboardManager/);
  assert.match(copyAndroid, /LiveRegionMode\.Polite/);
  assert.match(copyAndroid, /werewolfSeatBackground\(bgColor, seated, t, shape\)/);

  const toolIos = readFileSync(new URL('WerewolfToolCallRuntime.swift', RUNTIME_IOS), 'utf8');
  const toolAndroid = readFileSync(new URL('WerewolfToolCallRuntime.kt', RUNTIME_ANDROID), 'utf8');
  assert.match(toolIos, /WerewolfSpinnerArc/);
  assert.match(toolIos, /layoutDirection == \.rightToLeft \? -90 : 90/);
  assert.match(toolIos, /\.monospacedDigit\(\)/);
  assert.match(toolAndroid, /WerewolfSpinnerArc/);
  assert.match(toolAndroid, /if \(isRtl\) -90f else 90f/);
  assert.match(toolAndroid, /fontFeatureSettings = "tnum"/);

  const citationIos = readFileSync(new URL('WerewolfCitationRuntime.swift', RUNTIME_IOS), 'utf8');
  const citationAndroid = readFileSync(new URL('WerewolfCitationRuntime.kt', RUNTIME_ANDROID), 'utf8');
  assert.match(citationIos, /func werewolfCitationDeriveDomain/);
  assert.match(citationIos, /func werewolfCitationSafeHref/);
  assert.match(citationIos, /\.flipsForRightToLeftLayoutDirection\(true\)/);
  assert.match(citationIos, /\.accessibilityAddTraits\(\.isLink\)/);
  assert.match(citationAndroid, /fun werewolfCitationDeriveDomain/);
  assert.match(citationAndroid, /fun werewolfCitationSafeHref/);
  assert.match(citationAndroid, /android\.net\.Uri/);
  assert.match(citationAndroid, /LocalUriHandler\.current/);
});
