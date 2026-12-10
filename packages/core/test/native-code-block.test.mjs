import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/code-block.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return {
    ir,
    swift: emitSwift(ir, { version: VERSION }),
    kotlin: emitKotlin(ir, { version: VERSION }),
  };
}

test('the CodeBlock spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred, {
    props: ['showLanguage', 'highlightLines', 'wrap', 'defaultWrap', 'onWrapChange', 'showWrapButton', 'highlight', 'maxHeight', 'labels'],
    states: ['highlighted'],
  });
});

test('swift: horizontal scroll, line numbers with startLine, header and copy button', () => {
  const { swift } = emitted();
  assert.equal(swift.path, 'WerewolfCodeBlock.swift');
  const code = swift.content;
  assert.match(code, /public struct WerewolfCodeBlock: View \{/);
  assert.match(code, /public enum WerewolfCodeBlockVariant/);
  assert.match(code, /public enum WerewolfCodeBlockSize/);
  assert.match(code, /ScrollView\(\.horizontal\)/);
  assert.match(code, /werewolfIcons\.copy/);
  assert.match(code, /\.werewolfHitArea\(\)/);
  assert.match(code, /\.monospacedDigit\(\)/);
  assert.match(code, /\.accessibilityLabel\(\(copyLabel \?\? strings\.copyCode\)\)/);
  assert.match(code, /\.accessibilityHidden\(true\)/);
  assert.match(code, /t\.colorBackgroundSunken/);
  assert.match(code, /t\.colorBackgroundSurface/);
  assert.match(code, /t\.radiusContainer/);
});

test('compose: horizontal scroll, line numbers with startLine, header and copy button', () => {
  const { kotlin } = emitted();
  assert.equal(kotlin.path, 'android/WerewolfCodeBlock.kt');
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfCodeBlock\(/);
  assert.match(code, /enum class WerewolfCodeBlockVariant/);
  assert.match(code, /enum class WerewolfCodeBlockSize/);
  assert.match(code, /horizontalScroll\(rememberScrollState\(\)\)/);
  assert.match(code, /LocalWerewolfIcons\.current\.copy/);
  assert.match(code, /\.werewolfHitArea\(\)/);
  assert.match(code, /fontFeatureSettings = "tnum"/);
  assert.match(code, /contentDescription = copyLabel/);
  assert.match(code, /clearAndSetSemantics/);
  assert.match(code, /softWrap = false/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules and are deterministic', () => {
  const first = emitted();
  const second = emitted();
  assert.equal(first.swift.content, second.swift.content);
  assert.equal(first.kotlin.content, second.kotlin.content);
  assert.deepEqual(checkOutputRules(first.swift.content, first.ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(first.kotlin.content, first.ir, 'kotlin'), []);
  assert.doesNotMatch(first.swift.content, /\u2014/);
  assert.doesNotMatch(first.kotlin.content, /\u2014/);
});
