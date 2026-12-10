import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/data-trend.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the DataTrend spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred, { props: ['trendLabels'] });
});

test('the tone comes from the direction alone: success, danger, neutral, and no tone prop', () => {
  assert.equal(spec.props.tone, undefined);
  const { variants } = spec.tokens;
  assert.equal(variants.trend.up.content.color, 'color-text-success');
  assert.equal(variants.trend.down.content.color, 'color-text-danger');
  assert.equal(variants.trend.flat.content.color, 'color-text-secondary');
  const { swift, kotlin } = emitted();
  assert.match(swift, /t\.colorTextSuccess/);
  assert.match(swift, /t\.colorTextDanger/);
  assert.match(kotlin.content, /colorTextSuccess/);
  assert.match(kotlin.content, /colorTextDanger/);
});

test('swift: tabular value, one spoken label per direction, and minimum heights only', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfDataTrend: View \{/);
  assert.match(swift, /Text\(value\)[\s\S]*?\.monospacedDigit\(\)/);
  for (const t of ['up', 'down', 'flat']) {
    assert.match(swift, new RegExp(`if trend == \\.${t} \\{`));
    assert.match(swift, new RegExp(`\\.accessibilityLabel\\(\\[${t}Label, change\\]\\.joined\\(separator: " "\\)\\)`));
  }
  assert.match(swift, /werewolfIcons\.arrowUp/);
  assert.match(swift, /werewolfIcons\.arrowDown/);
  assert.match(swift, /werewolfIcons\.minus/);
  assert.match(swift, /upLabel: String\? = nil/);
  assert.match(swift, /upLabel: upLabel \?\? strings\.trendUp/);
  assert.doesNotMatch(swift, /\.frame\(height:/);
  assert.doesNotMatch(swift, /\.lineLimit\(/);
});

test('compose: tabular value, one spoken label per direction, and no fixed text height', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fontFeatureSettings = "tnum"/);
  for (const t of ['up', 'down', 'flat']) {
    assert.match(code, new RegExp(`contentDescription = listOf\\(${t}Label, change\\)\\.joinToString\\(" "\\)`));
  }
  assert.match(code, /LocalWerewolfIcons\.current\.arrowUp/);
  assert.doesNotMatch(code, /\.height\(/);
  assert.doesNotMatch(code, /maxLines/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
