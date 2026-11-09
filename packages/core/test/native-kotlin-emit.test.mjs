import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createNativeGenerator } from '../src/native/index.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { resolveSpec } from '../src/native/resolve.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const staticBox = readJson('./fixtures/native/static-box.json');
const pressableBox = readJson('./fixtures/native/pressable-box.json');
const bindingProperties = readJson('../../../components/binding-properties.json');
const TEST_VERSION = '0.0.0-test';
const catalogVersion = '0.1.0-beta.1';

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
    for (const match of line.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)f?\b/g)) {
      const value = Number(match[1]);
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
  assert.match(first.files[0].content, /^\/\/ Generated file, must not be edited by hand\. Source: components\/static-box\.spec\.json \(werewolf-ui 0\.1\.0-beta\.1\)\./);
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
