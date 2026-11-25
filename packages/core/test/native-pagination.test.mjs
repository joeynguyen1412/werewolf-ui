import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/pagination.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfPaginationRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfPaginationRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Pagination spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['getHref', 'isActive']);
  for (const prop of ['page', 'pageCount', 'onPageChange', 'siblingCount', 'label', 'previousLabel', 'nextLabel']) {
    assert.deepEqual(spec.props[prop].platforms, ['ios', 'android']);
  }
});

test('swift: emits WerewolfPagination delegating to WerewolfPaginationControl with FlowLayout, chevronStart/End, ellipsis, and hit areas', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfPagination: View \{/);
  assert.match(swift, /page: Int/);
  assert.match(swift, /pageCount: Int/);
  assert.match(swift, /siblingCount: Int = 1/);
  assert.match(swift, /onPageChange: \(\(Int\) -> Void\)\? = nil/);
  assert.match(swift, /WerewolfPaginationControl\(/);
  assert.match(iosRuntime, /WerewolfFlowLayout\(/);
  assert.match(iosRuntime, /werewolfIcons\.chevronStart/);
  assert.match(iosRuntime, /werewolfIcons\.chevronEnd/);
  assert.match(iosRuntime, /werewolfIcons\.ellipsis/);
  assert.match(iosRuntime, /\.werewolfHitArea\(\)/);
  assert.match(iosRuntime, /\.monospacedDigit\(\)/);
});

test('compose: emits WerewolfPagination delegating to WerewolfPaginationControl with FlowRow, chevronStart/End, ellipsis, and hit areas', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfPagination\(/);
  assert.match(code, /page: Int/);
  assert.match(code, /pageCount: Int/);
  assert.match(code, /onPageChange: \(\(Int\) -> Unit\)\? = null/);
  assert.match(code, /WerewolfPaginationControl\(/);
  assert.match(androidRuntime, /FlowRow\(/);
  assert.match(androidRuntime, /icons\.chevronStart/);
  assert.match(androidRuntime, /icons\.chevronEnd/);
  assert.match(androidRuntime, /icons\.ellipsis/);
  assert.match(androidRuntime, /\.werewolfHitArea\(\)/);
  assert.match(androidRuntime, /fontFeatureSettings = "tnum"/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
