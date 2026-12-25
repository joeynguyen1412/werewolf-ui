import test from 'node:test';
import { nativeSpecs, pascal } from '../../../scripts/native-components.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createNativeGenerator } from '../src/native/index.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { evaluate, propertyBlocks } from './helpers/native-source.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const staticBox = readJson('./fixtures/native/static-box.json');
const pressableBox = readJson('./fixtures/native/pressable-box.json');
const bindingProperties = readJson('../../../components/binding-properties.json');
const TEST_VERSION = '0.0.0-test';
const catalogVersion = '0.2.3';

const tokenNames = [
  'radius-element', 'size-inline-md', 'spacing-md', 'font-family-sans', 'font-size-sm', 'font-weight-medium',
  'color-background-surface', 'color-text-primary', 'color-accent', 'color-text-on-accent', 'size-element-md',
  'duration-fast', 'ease-standard', 'font-size-md', 'color-overlay-hover-on-accent', 'color-overlay-pressed-on-accent',
  'scale-pressed', 'color-focus-ring', 'outline-width-focus-ring', 'outline-offset-focus-ring',
  'color-background-disabled', 'color-text-disabled',
];

const dark = {};
for (const name of tokenNames) {
  if (name.startsWith('color-')) dark[name] = '#111111';
  else if (name.startsWith('font-family')) dark[name] = 'Geist';
  else if (name.startsWith('ease-')) dark[name] = 'curve';
  else if (name.startsWith('font-weight')) dark[name] = '500';
  else dark[name] = '16px';
}
dark['size-inline-md'] = '24px';

const native = createNativeGenerator({
  items: [
    { name: 'static-box', spec: staticBox },
    { name: 'pressable-box', spec: pressableBox },
  ],
  bindingProperties,
  tokens: { defaults: { dark, light: { ...dark }, touch: { 'size-element-md': '36px' } } },
  dataVersion: catalogVersion,
});

const tokenBag = { defaults: { dark, light: { ...dark }, touch: { 'size-element-md': '36px' } } };

function emit(spec) {
  const ir = resolveSpec(spec, { bindingProperties, tokens: tokenBag });
  return emitKotlin(ir, { version: TEST_VERSION, spec, tokens: tokenBag });
}

const allowedImport = /^(androidx\.compose\.(ui|foundation|animation|runtime)(\.|$)|dev\.werewolfui\.(tokens|runtime)(\.|$))/;

function lintKotlin(source, fileName) {
  const problems = [];
  if (!source.endsWith('\n') || source.endsWith('\n\n')) problems.push('ending newline');
  if (/[ \t]+$/m.test(source)) problems.push('trailing whitespace');
  if (!source.startsWith('// Generated file, must not be edited by hand. Source: components/')) problems.push('header');
  if (!source.includes(`(werewolf-ui ${TEST_VERSION}).`)) problems.push('test version');
  if (source.includes('\u2014')) problems.push('em dash');
  if (!balanced(source)) problems.push('unbalanced braces or parentheses');
  if (/^(androidx\.|dev\.werewolfui\.)/m.test(source)) problems.push('missing import keyword');
  if (!/^import /m.test(source)) problems.push('no imports');
  if (/#[0-9A-Fa-f]{3,8}\b|Color\(\s*0x|0x[0-9A-Fa-f]+/.test(source)) problems.push('hardcoded color');
  const composable = fileName.slice(fileName.lastIndexOf('/') + 1, -3);
  if (!new RegExp(`fun ${composable}\\(`).test(source)) problems.push('file name differs from the composable');
  const imports = [...source.matchAll(/^import ([\w.]+)/gm)].map((match) => match[1]);
  const rejected = imports.filter((item) => !allowedImport.test(item) || item.includes('material'));
  if (rejected.length > 0) problems.push(`import ${rejected.join(', ')}`);
  const stripped = source.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
  for (const line of stripped.split('\n')) {
    const expression = /\bt\.\w+/.test(line) && /[+\-*/]/.test(line);
    if (expression) continue;
    if (/Ratio\d+x\d+\s*->/.test(line)) continue;
    for (const match of line.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)f?\b/g)) {
      const value = Number(match[1]);
      if (/:\s*(Double|Float|Int)\s*=\s*$/.test(line.slice(0, match.index))) continue;
      if (value !== 0 && value !== 1) problems.push(`numeric literal ${match[0]}`);
    }
  }
  return problems;
}

function balanced(code) {
  const stripped = code.replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/\/\/.*$/gm, '');
  const stack = [];
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const character of stripped) {
    if ('([{'.includes(character)) stack.push(character);
    else if (pairs[character] && stack.pop() !== pairs[character]) return false;
  }
  return stack.length === 0;
}

function golden(fileName, content) {
  const problems = lintKotlin(content, fileName);
  assert.deepEqual(problems, [], problems.join('; '));
  const url = new URL(`./golden/android/${fileName}`, import.meta.url);
  if (process.env.UPDATE_GOLDEN === '1') {
    mkdirSync(new URL('./golden/android/', import.meta.url), { recursive: true });
    writeFileSync(url, content);
    return;
  }
  assert.equal(content, readFileSync(url, 'utf8'));
}

for (const spec of nativeSpecs()) {
  test(`${spec.name}: the Kotlin output has no warnings and matches the golden file`, () => {
    const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
    const file = emitKotlin(ir, { version: TEST_VERSION });
    assert.deepEqual(file.warnings, []);
    assert.equal(file.path, `android/Werewolf${pascal(spec.name)}.kt`);
    golden(`Werewolf${pascal(spec.name)}.kt`, file.content);
  });
}

test('android generate writes no files and ios is not implemented yet', () => {
  const emitter = readFileSync(new URL('../src/native/kotlin/emit.mjs', import.meta.url), 'utf8');
  const entry = readFileSync(new URL('../src/native/index.mjs', import.meta.url), 'utf8');
  assert.equal(emitter.includes('node:fs') || emitter.includes('writeFile'), false);
  assert.equal(entry.includes('node:fs') || entry.includes('writeFile'), false);
  const first = native.generate({ name: 'static-box', platform: 'android' });
  const second = native.generate({ name: 'static-box', platform: 'android' });
  assert.equal(first.files[0].content, second.files[0].content);
  assert.deepEqual(first.deferred, { variant: [], props: [] });
  assert.deepEqual(first.warnings, []);
  assert.throws(() => native.generate({ name: 'pressable-box', platform: 'ios' }), {
    code: 'WW_NATIVE_UNSUPPORTED',
    message: 'iOS emission is not implemented yet.',
    exitCode: 2,
  });
  assert.throws(() => native.generate({ name: 'missing', platform: 'android' }), { code: 'WW_COMPONENT', exitCode: 2 });
  assert.throws(() => native.generate({ name: 'static-box', platform: 'web' }), { code: 'WW_ARGUMENT', exitCode: 2 });
  assert.match(first.files[0].content, /^\/\/ Generated file, must not be edited by hand\. Source: components\/static-box\.spec\.json \(werewolf-ui 0\.2\.3\)\./);
  assert.throws(() => emitKotlin(resolveSpec(staticBox, { bindingProperties, tokens: tokenBag }), { spec: staticBox, tokens: tokenBag }), /version/);
});

test('generate resolves through the same method as resolve', () => {
  const calls = [];
  const original = native.resolve;
  native.resolve = (args) => {
    calls.push(args);
    return original.call(native, args);
  };
  try {
    const generated = native.generate({ name: 'pressable-box', platform: 'android' });
    assert.deepEqual(calls, [{ name: 'pressable-box' }]);
    const direct = original.call(native, { name: 'pressable-box' });
    assert.equal(generated.deferred.variant.length, direct.deferred.variant.length);
  } finally {
    native.resolve = original;
  }
});

test('generate fails with the same error resolve fails with', () => {
  const bad = createNativeGenerator({
    items: [{ name: 'bad', spec: { name: 'bad', tokens: { base: { root: { height: 'missing-token' } } } } }],
    bindingProperties,
    tokens: tokenBag,
    dataVersion: catalogVersion,
  });
  const resolveError = errorOf(() => bad.resolve({ name: 'bad' }));
  const generateError = errorOf(() => bad.generate({ name: 'bad', platform: 'android' }));
  assert.equal(generateError.message, resolveError.message);
  assert.equal(generateError.constructor, resolveError.constructor);
});

test('static box golden is a row with fill and text', () => {
  const file = emit(staticBox);
  assert.equal(file.path, 'android/WerewolfStaticBox.kt');
  assert.equal(file.content.includes('werewolfHitArea'), false);
  assert.equal(file.content.includes('BasicText'), true);
  assert.equal(file.content.includes('Row('), true);
  assert.equal(file.content.includes('t.sizeInlineMd / 2'), true);
  assert.equal(file.content.includes('LocalWerewolfContentColor'), true);
  assert.ok(file.content.includes('// werewolf:variant=neutral'));
  assert.ok(file.content.includes('// werewolf:variant=accent'));
  golden('WerewolfStaticBox.kt', file.content);
});

test('pressable box golden reads interaction state and calls the runtime helpers', () => {
  const file = emit(pressableBox);
  assert.equal(file.path, 'android/WerewolfPressableBox.kt');
  assert.deepEqual(file.warnings, []);
  for (const name of [
    'LocalWerewolf',
    'LocalWerewolfContentColor',
    'werewolfOverlay',
    'werewolfFocusRing',
    'werewolfHitArea',
    'rememberReduceMotion',
    'collectIsPressedAsState',
    'collectIsHoveredAsState',
    'collectIsFocusedAsState',
    'tween(',
    'CubicBezierEasing',
    'graphicsLayer',
    'Role.Button',
    't.scalePressed',
    't.durationFastMs',
    't.easeStandard',
  ]) {
    assert.equal(file.content.includes(name), true, name);
  }
  assert.equal(file.content.includes('androidx.compose.material'), false);
  const again = emit(pressableBox).content;
  assert.equal(file.content, again);
  golden('WerewolfPressableBox.kt', file.content);
});

const STATE_PRECEDENCE = ['disabled', 'pressed', 'hover', 'focus-visible', 'default'];

function propertyBlock(content, property) {
  const marker = `// werewolf:property=${property}`;
  const start = content.indexOf(marker);
  assert.notEqual(start, -1, marker);
  const next = content.indexOf('// werewolf:property=', start + marker.length);
  return content.slice(start, next === -1 ? content.length : next);
}

function stateMarkers(block) {
  return [...block.matchAll(/\/\/ werewolf:state=([\w+-]+)/g)].map((match) => match[1]);
}

function holds(condition, flags) {
  return condition.split('&&').every((atom) => {
    const text = atom.trim();
    if (text.startsWith('!')) return !flags[text.slice(1)];
    return Boolean(flags[text]);
  });
}

function branchTaken(block, flags) {
  const parts = block.split(/\/\/ werewolf:state=/).slice(1);
  for (const part of parts) {
    const state = part.slice(0, part.indexOf('\n')).trim();
    if (state === 'default') return 'default';
    const condition = part.match(/if \(([^)]+)\)/);
    assert.ok(condition, state);
    if (holds(condition[1], flags)) return state;
  }
  return 'none';
}

test('pressable: each property checks its own states in precedence order', () => {
  const content = emit(pressableBox).content;
  for (const property of ['root.background-color', 'root.overlay', 'root.scale', 'root.outline-color']) {
    const states = stateMarkers(propertyBlock(content, property));
    const ranks = states.map((state) => STATE_PRECEDENCE.indexOf(state));
    assert.deepEqual(ranks, [...ranks].sort((left, right) => left - right), `${property}: ${states.join(',')}`);
  }
  assert.deepEqual(stateMarkers(propertyBlock(content, 'root.overlay')), ['pressed', 'hover', 'default']);
  assert.deepEqual(stateMarkers(propertyBlock(content, 'root.outline-color')), ['focus-visible', 'default']);
  assert.deepEqual(stateMarkers(propertyBlock(content, 'root.background-color')), ['disabled', 'default']);
});

test('pressable: focus and hover together keep the focus ring', () => {
  const content = emit(pressableBox).content;
  const flags = { enabled: true, pressed: false, hovered: true, focusVisible: true };
  const outline = propertyBlock(content, 'root.outline-color');
  assert.equal(branchTaken(outline, flags), 'focus-visible');
  assert.doesNotMatch(outline, /hovered/);
  assert.match(content, /\.werewolfFocusRing\(\s*rootOutlineColor != null/);
  assert.equal(branchTaken(propertyBlock(content, 'root.overlay'), flags), 'hover');
});

function errorOf(run) {
  try {
    run();
  } catch (error) {
    return error;
  }
  assert.fail('expected an error');
}

const catalog = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const badgeSpec = catalog.items.find((item) => item.name === 'badge').spec;

function emitBadge() {
  const ir = resolveSpec(badgeSpec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  return { ir, file: emitKotlin(ir, { version: TEST_VERSION }) };
}

const HUES = {
  default: 'Gray', accent: 'AccentHot', destructive: 'Danger', success: 'Success', warning: 'Warning', info: 'Info', outline: 'Gray',
  red: 'Red', orange: 'Orange', yellow: 'Yellow', green: 'Green', teal: 'Teal', blue: 'Blue', purple: 'Purple', pink: 'Pink',
};

test('badge: the shape is emitted, so the binding check covers every variant and size', () => {
  const { ir, file } = emitBadge();
  assert.equal(ir.combinations.length, 30);
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfBadge.kt');
  assert.equal(file.content.includes('werewolfHitArea'), false);
  assert.equal(file.content.includes('androidx.compose.material'), false);
  golden('WerewolfBadge.kt', file.content);
});

test('badge: 15 variants by 2 sizes keep their fill, text, border and dot color with or without the dot', () => {
  const { file } = emitBadge();
  const blocks = propertyBlocks(file.content, 'kotlin');
  for (const variant of Object.keys(HUES)) {
    for (const size of ['sm', 'md']) {
      const selection = { variant, size };
      assert.equal(evaluate(blocks.get('dot.background-color'), selection, 'default'), `t.color${HUES[variant]}`, `${variant} dot`);
      assert.equal(evaluate(blocks.get('root.height'), selection, 'default'), size === 'sm' ? 't.sizeInlineSm' : 't.sizeInlineMd', `${variant} ${size} height`);
      assert.equal(evaluate(blocks.get('root.padding-inline'), selection, 'default'), size === 'sm' ? 't.spacingXs' : 't.spacingSm', `${variant} ${size} padding`);
      assert.equal(evaluate(blocks.get('dot.width'), selection, 'default'), 't.spacing2xs * 3', `${variant} ${size} dot width`);
      assert.equal(evaluate(blocks.get('dot.height'), selection, 'default'), 't.spacing2xs * 3', `${variant} ${size} dot height`);
    }
    const fill = evaluate(blocks.get('root.background-color'), { variant, size: 'md' }, 'default');
    if (variant === 'outline') assert.equal(fill, 'null');
    else assert.match(fill, /^t\.color(Background\w+|AccentMuted)$/, variant);
    const border = evaluate(blocks.get('root.border-color'), { variant, size: 'md' }, 'default');
    assert.equal(border, variant === 'outline' ? 't.colorBorder' : 'null', `${variant} border`);
  }
  assert.equal(evaluate(blocks.get('root.color'), { variant: 'accent', size: 'md' }, 'default'), 't.colorTextOnMuted');
  assert.equal(evaluate(blocks.get('icon.color'), { variant: 'accent', size: 'sm' }, 'default'), 't.colorIconAccent');
  assert.equal(evaluate(blocks.get('root.border-width'), { variant: 'outline', size: 'sm' }, 'default'), 't.borderWidth');
});

const BUTTON_VARIANTS = ['solid', 'secondary', 'soft', 'ghost', 'link', 'destructive', 'destructive-soft', 'glass'];
const BUTTON_SIZES = ['sm', 'md', 'lg', 'xl'];
const buttonSpec = catalog.items.find((item) => item.name === 'button').spec;

function emitButton() {
  const ir = resolveSpec(buttonSpec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  return { ir, file: emitKotlin(ir, { version: TEST_VERSION }) };
}

test('button: 8 variants by 4 sizes by 5 states resolve, and glossy stays deferred', () => {
  const { ir, file } = emitButton();
  assert.equal(ir.combinations.length, BUTTON_VARIANTS.length * BUTTON_SIZES.length * 5);
  assert.deepEqual(ir.deferred.variant, ['glossy', 'destructive-glossy']);
  assert.deepEqual(ir.deferred.props, ['asChild', 'type']);
  assert.deepEqual(file.warnings, []);
  assert.doesNotMatch(file.content, /glossy|Glossy/);
  for (const variant of BUTTON_VARIANTS) {
    const name = variant.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    assert.ok(file.content.includes(`WerewolfButtonVariant.${name[0].toUpperCase()}${name.slice(1)}`), variant);
  }
  for (const size of BUTTON_SIZES) assert.ok(file.content.includes(`WerewolfButtonSize.${size[0].toUpperCase()}${size.slice(1)}`), size);
  golden('WerewolfButton.kt', file.content);
});

test('button: iconOnly requires an accessibility label, and loading drops the action without dropping focus', () => {
  const { content } = emitButton().file;
  assert.match(content, /fun WerewolfButton\(\n {4}onClick: \(\) -> Unit,\n {4}modifier: Modifier = Modifier,/);
  assert.match(content, /fun WerewolfButton\(\n {4}onClick: \(\) -> Unit,\n {4}iconOnly: Boolean,\n {4}accessibilityLabel: String,/);
  assert.match(content, /iconOnly = false,/);
  assert.match(content, /accessibilityLabel = "",/);
  assert.match(content, /onClick = \{ if \(!loading\) onClick\(\) \}/);
  assert.match(content, /enabled = enabled,/);
  assert.match(content, /val busyLabel = LocalWerewolfStrings\.current\.busy/);
  assert.match(content, /if \(loading\) stateDescription = busyLabel/);
  assert.match(content, /if \(loading && !\(iconOnly \|\| \(leadingIcon == null && loadingText\.isEmpty\(\)\)\)\) \{\n\s+CompositionLocalProvider\(LocalWerewolfContentColor provides iconColor\) \{\n\s+WerewolfSpinnerArc\(size = iconWidth\)/);
  assert.match(content, /\(leadingIcon != null\) && !loading/);
  assert.doesNotMatch(content, /enabled = enabled && !loading/);
  assert.match(content, /if \(fullWidth \|\| buttonGroup\?\.fillsWidth == true \|\| buttonGroup\?\.isVertical == true\) Modifier\.fillMaxWidth\(\)/);
  assert.match(content, /if \(iconOnly && variant != WerewolfButtonVariant\.Link\) Modifier\.width\(rootHeight\)/);
  assert.match(content, /if \(iconOnly \|\| variant == WerewolfButtonVariant\.Link\) 0\.dp else rootPaddingInline/);
  assert.match(content, /werewolfShadow\(if \(buttonGroup\?\.attached == true \|\| rootBackgroundColor == t\.colorBackgroundMaterialChrome\) null else rootBoxShadow, buttonShape\)/);
});

test('button: loadingText cross-fades with the label over duration-fast', () => {
  const { content } = emitButton().file;
  assert.match(content, /targetValue = if \(loading && \(loadingText\.isNotEmpty\(\) \|\| iconOnly \|\| leadingIcon == null\)\) 0f else 1f/);
  assert.match(content, /WerewolfText\(\n\s+text = loadingText/);
  assert.match(content, /if \(reduced\) snap\(\) else tween\(durationMillis = rootTransitionDuration, easing = rootTransitionTimingFunction\.toCubicBezierEasing\(\)\)/);
  assert.equal(evaluate(propertyBlocks(content, 'kotlin').get('root.transition-duration'), { variant: 'solid', size: 'md' }, 'default'), 't.durationFastMs');
});

const switchSpec = catalog.items.find((item) => item.name === 'switch').spec;

function emitSwitch() {
  const ir = resolveSpec(switchSpec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  return { ir, file: emitKotlin(ir, { version: TEST_VERSION }) };
}

const inputSpec = catalog.items.find((item) => item.name === 'input').spec;

function emitInput() {
  const ir = resolveSpec(inputSpec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  return { ir, file: emitKotlin(ir, { version: TEST_VERSION }) };
}

test('input: the field, keyboard, secure entry, clear and reveal match the golden', () => {
  const { ir, file } = emitInput();
  assert.equal(ir.combinations.length, 4 * 5);
  assert.deepEqual(ir.deferred.components, ['InputGroup', 'InputGroupButton', 'InputGroupAddon']);
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfInput.kt');
  assert.match(file.content, /BasicTextField\(/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfInput.kt', file.content);
});

test('label: the note is a weighted spacer and a missing view keeps the default string', () => {
  const spec = readJson('../../../components/label.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfLabel.kt');
  assert.match(file.content, /Spacer\(Modifier\.weight\(1f\)\)/);
  assert.match(file.content, /text = LocalWerewolfStrings\.current\.required/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfLabel.kt', file.content);
});

test('separator: lines are weighted boxes in the border color and the label is optional', () => {
  const spec = readJson('../../../components/separator.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfSeparator.kt');
  assert.match(file.content, /Modifier\.weight\(1f\)\.height\(rootBorderTopWidth\)/);
  assert.match(file.content, /Modifier\.fillMaxHeight\(\)\.width\(rootBorderInlineStartWidth\)/);
  assert.match(file.content, /\.background\(rootBorderColor\)/);
  assert.doesNotMatch(file.content, /Shape/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfSeparator.kt', file.content);
});

test('card: the surface holds an optional header, the content and an optional footer', () => {
  const spec = readJson('../../../components/card.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfCard.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfCard.kt', file.content);
});

test('spinner: the arc takes its size from icon tokens and names itself for screen readers', () => {
  const spec = readJson('../../../components/spinner.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfSpinner.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfSpinner.kt', file.content);
});

test('empty-state: the title is the trailing content and the icon is hidden from assistive tech', () => {
  const spec = readJson('../../../components/empty-state.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfEmptyState.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfEmptyState.kt', file.content);
});

test('alert: the banner row holds an optional icon, the title with its body and an optional action', () => {
  const spec = readJson('../../../components/alert.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfAlert.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfAlert.kt', file.content);
});

test('token: the pill takes its hue pair and keeps the swatch and remove button deferred', () => {
  const spec = readJson('../../../components/token.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfToken.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfToken.kt', file.content);
});

test('kbd: the key is a bordered box around its label', () => {
  const spec = readJson('../../../components/kbd.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfKbd.kt');
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfKbd.kt', file.content);
});

test('skeleton: the block pulses on duration-loop through the reduce-motion helper and has no rectangular case', () => {
  const spec = readJson('../../../components/skeleton.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfSkeleton.kt');
  assert.match(file.content, /\.werewolfPulse\(t\.durationLoopMs\)/);
  assert.doesNotMatch(file.content, /Rectangular/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfSkeleton.kt', file.content);
});

test('link: the label is underlined and the link is a pressable box', () => {
  const spec = readJson('../../../components/link.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfLink.kt');
  assert.match(file.content, /TextDecoration\.Underline/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfLink.kt', file.content);
});

test('textarea: the field wraps over rows lines in a vertical group', () => {
  const spec = readJson('../../../components/textarea.spec.json');
  const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
  const file = emitKotlin(ir, { version: TEST_VERSION });
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfTextarea.kt');
  assert.match(file.content, /singleLine = false/);
  assert.doesNotMatch(file.content, /PasswordVisualTransformation\(\)/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfTextarea.kt', file.content);
});

test('switch: every size and state resolves, and the thumb offset is right-to-left aware', () => {
  const { ir, file } = emitSwitch();
  assert.equal(ir.combinations.length, 3 * 10);
  assert.deepEqual(file.warnings, []);
  assert.equal(file.path, 'android/WerewolfSwitch.kt');
  assert.match(file.content, /import androidx\.compose\.foundation\.selection\.toggleable/);
  assert.doesNotMatch(file.content, /androidx\.compose\.material/);
  golden('WerewolfSwitch.kt', file.content);
});

test('badge: the dot is a circle only when dot is set, and the label is the trailing content slot', () => {
  const { content } = emitBadge().file;
  assert.match(content, /dot: Boolean = false/);
  assert.match(content, /if \(dot\) \{\n\s+Box\(\n\s+modifier = Modifier\n\s+\.width\(dotWidth\)\n\s+\.height\(dotHeight\)\n\s+\.werewolfShadow\(dotBoxShadow, dotShape\)\n\s+\.background\(dotBackgroundColor, dotShape\),/);
  assert.match(content, /val dotShape = CircleShape/);
  assert.match(content, /enum class WerewolfBadgeSize/);
  assert.ok(content.indexOf('enum class WerewolfBadgeSize') < content.indexOf('enum class WerewolfBadgeVariant'));
  assert.ok(content.indexOf('WerewolfBadgeVariant.Outline ->') < content.indexOf('WerewolfBadgeVariant.Destructive ->'));
  assert.match(content, /icon: \(@Composable \(\) -> Unit\)\? = null/);
  assert.match(content, /label: @Composable \(\) -> Unit,/);
  assert.match(content, /if \(icon != null\)/);
  assert.match(content, /LocalWerewolfContentColor provides iconColor/);
  assert.match(content, /LocalWerewolfTextStyle provides rootTextStyle/);
  assert.match(content, /LocalWerewolfFonts\.current\.textStyle\(\n\s+when \(rootFontFamily\) \{\n\s+t\.fontFamilySans -> WerewolfFontRole\.Sans\n\s+else -> WerewolfFontRole\.Mono\n\s+\},\n\s+rootFontSize,\n\s+rootFontWeight,\n\s+TextUnit\.Unspecified,/);
  assert.ok(content.indexOf('LocalWerewolfTextStyle provides rootTextStyle') < content.indexOf('label()'));
  assert.match(content, /\n\s+label\(\)/);
  assert.doesNotMatch(content, /BasicText/);
  assert.match(content, /rootBackgroundColor \?: Color\.Transparent/);
  assert.match(content, /rootBorderColor \?: Color\.Transparent/);
  assert.equal(emitBadge().file.content, content);
});

const PAINT = /^\.(background|werewolfGlass|clip|border)\(/;

function shadowAfterPaint(content) {
  const late = [];
  let painted = null;
  let shadow = null;
  for (const line of content.split('\n')) {
    const item = line.trim();
    if (!item.startsWith('.')) {
      painted = null;
      shadow = null;
      continue;
    }
    if (/werewolfShadow\(/.test(item)) {
      if (painted) late.push(`${item} after ${painted}`);
      shadow = item;
    } else if (PAINT.test(item)) {
      painted ??= item;
      shadow = null;
    } else if (shadow && /^\.padding\(/.test(item)) late.push(`${item} between ${shadow} and the background`);
  }
  return late;
}

for (const spec of nativeSpecs()) {
  test(`${spec.name}: the Kotlin shadow comes before the background and the padding, with the part's shape`, () => {
    const ir = resolveSpec(spec, { bindingProperties: catalog.bindingProperties, tokens: catalog.tokens });
    const { content } = emitKotlin(ir, { version: TEST_VERSION });
    assert.deepEqual(shadowAfterPaint(content), []);
    for (const call of content.match(/werewolfShadow\([^\n]*/g) ?? []) assert.match(call, /^werewolfShadow\([^,]+, (\w*[Ss]hape\)|RoundedCornerShape\()/, call);
  });
}

test('werewolfShadow blurs a shadow around the shape and never fills the box', () => {
  const runtime = readFileSync(new URL('../src/native/runtime/android/WerewolfModifiers.kt', import.meta.url), 'utf8');
  const start = runtime.indexOf('fun Modifier.werewolfShadow(');
  const body = runtime.slice(start, runtime.indexOf('\n}\n', start));
  assert.match(body, /fun Modifier\.werewolfShadow\(layers: List<WerewolfShadowLayer>\?, shape: Shape\)/);
  assert.doesNotMatch(body, /drawRect\(/);
  assert.match(body, /BlurMaskFilter\(softRadius\(blur\)/);
  assert.match(body, /layer\.blur\.toPx\(\)/);
  assert.match(body, /layer\.spread\.toPx\(\)/);
  assert.match(body, /ClipOp\.Difference/);
  assert.match(body, /it\.inset/);
});
