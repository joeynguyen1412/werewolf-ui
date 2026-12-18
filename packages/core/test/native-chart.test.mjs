import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { plotForms } from '../src/native/mapping/plot.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/chart.spec.json', import.meta.url), 'utf8'));
const iosPlot = readFileSync(new URL('../src/native/runtime/ios/WerewolfPlot.swift', import.meta.url), 'utf8');
const androidPlot = readFileSync(new URL('../src/native/runtime/android/WerewolfPlot.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }), kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Chart spec passes native completeness checks for v1 forms and deferred props', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...plotForms, ...spec.native.deferred.type].sort(), [...spec.props.type.values].sort());
  assert.deepEqual([...spec.native.deferred.props].sort(), ['benchmark', 'columns', 'compact', 'emptyAction', 'marker', 'markers', 'range', 'table', 'thresholds', 'weekStartsOn']);
  assert.deepEqual(spec.props.haptics.platforms, ['ios', 'android']);
});

test('swift: emits WerewolfChart with token bindings, legend item, and no chart framework', () => {
  const { swift } = emitted();
  const code = swift.content;
  assert.equal(swift.path, 'WerewolfChart.swift');
  assert.match(code, /public struct WerewolfChart: View \{/);
  assert.match(code, /WerewolfChartPlotView\(/);
  assert.match(code, /WerewolfChartLegendItem\(/);
  assert.match(code, /WerewolfFlowLayout\(/);
  assert.doesNotMatch(code, /^import Charts/m);
  for (const token of ['fontFamilySans', 'fontSizeSm', 'colorTextPrimary', 'spacingMd', 'opacityPending']) {
    assert.match(code, new RegExp(`t\\.${token}\\b`), `Swift references t.${token}`);
  }
  assert.match(iosPlot, /public struct WerewolfChartLegendItem: View/);
  assert.match(iosPlot, /\.werewolfHitArea\(\)/);
});

test('compose: emits WerewolfChart with token bindings, legend item, and no chart library', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.equal(kotlin.path, 'android/WerewolfChart.kt');
  assert.match(code, /fun WerewolfChart\(/);
  assert.match(code, /WerewolfChartPlotView\(/);
  assert.match(code, /WerewolfChartLegendItem\(/);
  assert.match(code, /FlowRow\(/);
  assert.doesNotMatch(code, /androidx\.compose\.material|vico|mpandroidchart/i);
  for (const token of ['fontFamilySans', 'fontSizeSm', 'colorTextPrimary', 'spacingMd', 'opacityPending']) {
    assert.match(code, new RegExp(`t\\.${token}\\b`), `Kotlin references t.${token}`);
  }
  assert.match(androidPlot, /fun WerewolfChartLegendItem\(/);
  assert.match(androidPlot, /\.werewolfHitArea\(\)/);
});

test('both outputs are deterministic, follow generated output rules, and contain no em dashes', () => {
  const first = emitted();
  const second = emitted();
  assert.equal(first.swift.content, second.swift.content);
  assert.equal(first.kotlin.content, second.kotlin.content);
  assert.doesNotMatch(first.swift.content, /\u2014/);
  assert.doesNotMatch(first.kotlin.content, /\u2014/);
  assert.deepEqual(checkOutputRules(first.swift.content, first.ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(first.kotlin.content, first.ir, 'kotlin'), []);
});
