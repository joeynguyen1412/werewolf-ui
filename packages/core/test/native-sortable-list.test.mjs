import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/sortable-list.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfSortableListRuntime.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfSortableListRuntime.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the SortableList spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['labels']);
  for (const prop of ['label', 'value', 'defaultValue', 'onValueChange', 'size', 'disabled']) {
    assert.deepEqual(spec.props[prop].platforms, ['web', 'ios', 'android']);
  }
  assert.deepEqual(spec.props.items.platforms, ['ios', 'android']);
});

test('swift: emits WerewolfSortableList delegating to WerewolfSortableListControl with gripVertical, drag gesture, and Move up/down actions', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfSortableList: View \{/);
  assert.match(swift, /items: \[WerewolfSortableItem\]/);
  assert.match(swift, /size: WerewolfSortableListSize = \.md/);
  assert.match(swift, /WerewolfSortableListControl\(/);
  assert.match(iosRuntime, /werewolfIcons\.gripVertical/);
  assert.match(iosRuntime, /DragGesture\(/);
  assert.match(iosRuntime, /strings\.moveUp/);
  assert.match(iosRuntime, /strings\.moveDown/);
  assert.match(iosRuntime, /WerewolfSortableAccessibilityActions/);
  assert.match(iosRuntime, /\.werewolfHitArea\(\)/);
});

test('compose: emits WerewolfSortableList delegating to WerewolfSortableListControl with gripVertical, drag gesture, and CustomAccessibilityAction', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfSortableList\(/);
  assert.match(code, /items: List<WerewolfSortableItem>/);
  assert.match(code, /size: WerewolfSortableListSize = WerewolfSortableListSize\.Md/);
  assert.match(code, /WerewolfSortableListControl\(/);
  assert.match(androidRuntime, /icons\.gripVertical/);
  assert.match(androidRuntime, /detectDragGestures/);
  assert.match(androidRuntime, /CustomAccessibilityAction\(strings\.moveUp\)/);
  assert.match(androidRuntime, /CustomAccessibilityAction\(strings\.moveDown\)/);
  assert.match(androidRuntime, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('a drag keeps the order until the drop: the row follows the finger and the passed rows slide, on both platforms', () => {
  // iOS: measured in the list's own space, so the moving row cannot feed its own offset back into the gesture.
  assert.match(iosRuntime, /DragGesture\(minimumDistance: 2, coordinateSpace: \.named\(werewolfSortableSpace\)\)/);
  assert.match(iosRuntime, /\.coordinateSpace\(name: werewolfSortableSpace\)/);
  // The order changes once, in the drop, never while the finger moves.
  const iosMoves = [...iosRuntime.matchAll(/moveSortableValue\(currentOrder/g)].length;
  assert.equal(iosMoves, 2, 'iOS: one move in the drop, one for the accessibility actions');
  assert.match(iosRuntime, /private func dragEnded[\s\S]*withAnimation[\s\S]*moveSortableValue\(currentOrder, from: ended\.from, to: ended\.to\)/);
  assert.match(iosRuntime, /\.transaction \{ transaction in\n\s+if isDragging \{ transaction\.animation = nil \}/);
  assert.match(iosRuntime, /sortableTarget\(centers:/);
  // A system cancel puts the rows back.
  assert.match(iosRuntime, /@GestureState private var gestureActive/);
  // Android: one composition per item, a gesture that never restarts mid-drag, and the latest order read at the drop.
  assert.match(androidRuntime, /key\(item\.value\) \{/);
  assert.match(androidRuntime, /\.pointerInput\(item\.value, itemDisabled\) \{/);
  assert.match(androidRuntime, /rememberUpdatedState\(currentOrder\)/);
  assert.doesNotMatch(androidRuntime, /onDrag = \{[\s\S]*?internalOrder = [\s\S]*?\},\n\s+onDragEnd/);
  assert.match(androidRuntime, /onDragEnd = \{[\s\S]*moveSortableValue\(latestOrder, ended\.from, ended\.to\)/);
  assert.match(androidRuntime, /sortableTarget\(current\.centers/);
  assert.match(androidRuntime, /animateFloatAsState\(\n\s+targetValue = slideTarget/);
  assert.match(androidRuntime, /settlePx\.animateTo\(0f/);
});
