import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/breadcrumb.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfBreadcrumbRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfBreadcrumbRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Breadcrumb spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['asChild']);
  for (const prop of ['items', 'label', 'maxItems']) {
    assert.deepEqual(spec.props[prop].platforms, ['ios', 'android']);
  }
});

test('swift: emits WerewolfBreadcrumb delegating to WerewolfBreadcrumbControl with FlowLayout, chevronEnd, and ellipsis Menu', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfBreadcrumb: View \{/);
  assert.match(swift, /items: \[WerewolfBreadcrumbItem\]/);
  assert.match(swift, /label: String\? = nil,/);
  assert.match(swift, /label: label \?\? strings\.breadcrumb/);
  assert.match(swift, /maxItems: Int\? = nil/);
  assert.match(swift, /WerewolfBreadcrumbControl\(/);
  assert.match(iosRuntime, /WerewolfFlowLayout\(/);
  assert.match(iosRuntime, /werewolfIcons\.chevronEnd/);
  assert.match(iosRuntime, /\.werewolfHitArea\(\)/);
});

test('compose: emits WerewolfBreadcrumb delegating to WerewolfBreadcrumbControl with FlowRow, chevronEnd, and ellipsis menu', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfBreadcrumb\(/);
  assert.match(code, /items: List<WerewolfBreadcrumbItem>/);
  assert.match(code, /label: String = LocalWerewolfStrings\.current\.breadcrumb/);
  assert.match(code, /maxItems: Int\? = null/);
  assert.match(code, /WerewolfBreadcrumbControl\(/);
  assert.match(androidRuntime, /FlowRow\(/);
  assert.match(androidRuntime, /icons\.chevronEnd/);
  assert.match(androidRuntime, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
