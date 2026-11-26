import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/attachment-preview.spec.json', import.meta.url), 'utf8'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the AttachmentPreview spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.requires, ['progress', 'button']);
  assert.deepEqual([...spec.native.deferred.props].sort(), ['fileSize', 'formatSize', 'href', 'labels', 'src']);
  assert.deepEqual(spec.native.deferred.keyboard, ['Tab', 'Enter / Space']);
  assert.deepEqual(spec.props.thumbnail.platforms, ['ios', 'android']);
  assert.deepEqual(spec.props.sizeLabel.platforms, ['ios', 'android']);
  assert.deepEqual(spec.props.onPress.platforms, ['ios', 'android']);
});

test('swift: emits AttachmentPreview with thumbnail slot, file-type icons, Progress bar, error state, and remove Button', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfAttachmentPreview: View \{/);
  assert.match(swift, /name: String,/);
  assert.match(swift, /type: String\? = nil,/);
  assert.match(swift, /sizeLabel: String\? = nil,/);
  assert.match(swift, /thumbnail: AnyView\? = nil,/);
  assert.match(swift, /progress: Double\? = nil,/);
  assert.match(swift, /indeterminate: Bool = false,/);
  assert.match(swift, /error: String\? = nil,/);
  assert.match(swift, /onRemove: \(\(\) -> Void\)\? = nil,/);
  assert.match(swift, /action: \(\(\) -> Void\)\? = nil/);
  assert.match(swift, /WerewolfProgress\(value: indeterminate \? nil : progress, size: \.sm, variant: \.bar\)/);
  assert.match(swift, /WerewolfButton\(iconOnly: true, accessibilityLabel: resolvedRemoveLabel, size: \.sm, variant: \.ghost, action: onRemove\)/);
  assert.match(swift, /werewolfIcons\.filePdf/);
  assert.match(swift, /werewolfIcons\.x/);
  assert.match(swift, /t\.colorBorderDanger/);
  assert.match(swift, /t\.opacityPending/);
  assert.match(swift, /WerewolfMotion\(\)/);
});

test('compose: emits AttachmentPreview with thumbnail slot, file-type icons, Progress bar, error state, and remove Button', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfAttachmentPreview\(/);
  assert.match(code, /name: String,/);
  assert.match(code, /type: String\? = null,/);
  assert.match(code, /sizeLabel: String\? = null,/);
  assert.match(code, /thumbnail: \(@Composable \(\) -> Unit\)\? = null,/);
  assert.match(code, /progress: Float\? = null,/);
  assert.match(code, /indeterminate: Boolean = false,/);
  assert.match(code, /error: String\? = null,/);
  assert.match(code, /onRemove: \(\(\) -> Unit\)\? = null,/);
  assert.match(code, /onClick: \(\(\) -> Unit\)\? = null,/);
  assert.match(code, /WerewolfProgress\(/);
  assert.match(code, /WerewolfButton\(/);
  assert.match(code, /icons\.filePdf/);
  assert.match(code, /icons\.x/);
  assert.match(code, /t\.colorBorderDanger/);
  assert.match(code, /t\.opacityPending/);
  assert.match(code, /rememberReduceMotion\(\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('file-type icons exist in core and consumer WerewolfIcons on both platforms', () => {
  const swiftCore = readFileSync(new URL('../src/native/runtime/ios/WerewolfIcons.swift', import.meta.url), 'utf8');
  const swiftConsumer = readFileSync(new URL('../../cli/consumers/native/ios/Sources/Generated/Runtime/WerewolfIcons.swift', import.meta.url), 'utf8');
  const kotlinCore = readFileSync(new URL('../src/native/runtime/android/WerewolfIcons.kt', import.meta.url), 'utf8');
  const kotlinConsumer = readFileSync(new URL('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/runtime/WerewolfIcons.kt', import.meta.url), 'utf8');
  assert.equal(swiftCore, swiftConsumer);
  assert.equal(kotlinCore, kotlinConsumer);
  for (const name of ['file', 'fileText', 'filePdf', 'fileZip', 'music', 'photo', 'video']) {
    assert.match(swiftCore, new RegExp(`public var ${name}: Image`), name);
    assert.match(kotlinCore, new RegExp(`val ${name}: ImageVector = WerewolfIconDefaults\\.${name}`), name);
  }
});
