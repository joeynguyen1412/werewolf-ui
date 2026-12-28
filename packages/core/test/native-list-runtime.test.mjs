import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const root = new URL('../src/native/runtime/', import.meta.url);
const read = (path) => fs.readFile(new URL(path, root), 'utf8').catch(() => '');
const swift = await read('ios/WerewolfListRuntime.swift');
const kotlin = await read('android/WerewolfListRuntime.kt');
const swiftModifiers = await read('ios/WerewolfModifiers.swift');
const kotlinModifiers = await read('android/WerewolfModifiers.kt');

const HEADER = '// Werewolf native runtime. Hand-written, independent of the seed.';
const code = (text) => text.replace(/\/\/.*$/gm, '');

test('the list runtime exists on both platforms with the runtime header', () => {
  assert.ok(swift.startsWith(HEADER), 'ios/WerewolfListRuntime.swift');
  assert.ok(kotlin.startsWith(HEADER), 'android/WerewolfListRuntime.kt');
});

test('public names are present on both platforms', () => {
  for (const name of ['WerewolfListAction', 'WerewolfListActionTone', 'WerewolfSwipe', 'werewolfSwipeActions', 'WerewolfListContext']) {
    assert.ok(swift.includes(name), `ios ${name}`);
    assert.ok(kotlin.includes(name), `android ${name}`);
  }
  assert.match(swift, /var werewolfLargeText: Bool/);
  assert.match(swift, /struct WerewolfListRowStyle: ButtonStyle/);
  assert.match(swift, /func werewolfListScope\(/);
  assert.match(kotlin, /fun rememberLargeText\(\): Boolean/);
  assert.match(kotlin, /fun WerewolfListScope\(/);
  assert.match(kotlin, /fun Modifier\.werewolfSwipeActions\(/);
  assert.match(swift, /func werewolfSwipeActions\(leading: \[WerewolfListAction\], trailing: \[WerewolfListAction\]\)/);
  assert.match(kotlin, /fun Modifier\.werewolfSwipeActions\(\s*leading: List<WerewolfListAction>,\s*trailing: List<WerewolfListAction>/);
});

test('neither runtime uses a system list, a lazy container, a swipe API of the platform or a component library', () => {
  for (const [platform, text] of [['ios', swift], ['android', kotlin]]) {
    const body = code(text);
    assert.doesNotMatch(body, /\.swipeActions|LazyVStack|LazyColumn|anchoredDraggable|\bList\s*\(|androidx\.compose\.material/, platform);
  }
  const imports = [...kotlin.matchAll(/^import ([\w.]+)/gm)].map((match) => match[1]);
  const allowed = /^(androidx\.compose\.(ui|foundation|animation|runtime)\.|dev\.werewolfui\.|kotlin\.|kotlinx\.coroutines\.|android\.)/;
  for (const name of imports) assert.match(name, allowed, `${name} is not an allowed import`);
});

const constants = (text, names) => Object.fromEntries(names.map((name) => {
  const match = new RegExp(`(?:static let|const val|val) ${name}(?:: \\w+)? = ([0-9./ ]+?)(?:f)?\\s*$`, 'm').exec(text);
  return [name, match ? Function(`return ${match[1]}`)() : undefined];
}));

test('the swipe constants sit in one table on each platform and agree', () => {
  const names = ['minimumDistance', 'edgeGuard', 'settleFraction', 'settleSpeed', 'resistance'];
  const ios = constants(swift, names);
  const android = constants(kotlin, names);
  assert.deepEqual(ios, { minimumDistance: 16, edgeGuard: 20, settleFraction: 0.5, settleSpeed: 500, resistance: 1 / 3 });
  assert.deepEqual(android, ios);
  assert.match(swift, /enum WerewolfSwipe \{/);
  assert.match(kotlin, /object WerewolfSwipe \{/);
});

test('the settle uses durationMedium and easeStandard, and a drag never animates under reduce motion', () => {
  assert.match(swift, /motion\.animation\(theme\.easeStandard, duration: theme\.durationMedium\)/);
  assert.match(swift, /WerewolfMotion\(\)/);
  assert.match(kotlin, /theme\.durationMediumMs/);
  assert.match(kotlin, /theme\.easeStandard\.toCubicBezierEasing\(\)/);
  assert.match(kotlin, /rememberReduceMotion\(\)/);
  assert.match(kotlin, /if \(reduced\) state\.offset\.snapTo\(/);
  assert.match(swift, /reduced \? nil/);
  assert.doesNotMatch(code(swift), /withAnimation\(\.(easeInOut|spring|linear)/);
});

test('right to left flips the sign of the drag on both platforms', () => {
  assert.match(swift, /@Environment\(\\\.layoutDirection\)/);
  assert.match(swift, /layoutDirection == \.rightToLeft \? -1 : 1/);
  assert.match(kotlin, /LocalLayoutDirection\.current/);
  assert.match(kotlin, /LayoutDirection\.Rtl\) -1f else 1f/);
});

test('the settle rule is the same pure table on both platforms', () => {
  for (const text of [swift, kotlin]) {
    assert.match(text, /fun settle\(|func settle\(/);
    assert.ok(text.includes('settleFraction') && text.includes('settleSpeed') && text.includes('resistance'));
  }
});

test('tiles come from tokens: solid accent and danger with their own on tokens and pressed overlays', () => {
  for (const text of [swift, kotlin]) {
    for (const token of ['colorAccent', 'colorTextOnAccent', 'colorIconOnAccent', 'colorOverlayPressedOnAccent', 'colorDanger', 'colorTextOnDanger', 'colorIconOnDanger', 'colorOverlayPressedOnDanger', 'fontSizeXs', 'sizeTargetMin', 'spacingMd']) {
      assert.ok(text.includes(token), token);
    }
  }
  assert.doesNotMatch(code(swift) + code(kotlin), /#[0-9a-fA-F]{6}|Color\(0x|Color\(\.sRGB|Color\(red:/);
});

test('swipe is never the only path: every action is a custom action, a long press opens the tiles, closed tiles are hidden', () => {
  assert.match(swift, /\.accessibilityAction\(named: Text\(action\.label\)\)/);
  assert.match(kotlin, /CustomAccessibilityAction\(action\.label\)/);
  assert.match(kotlin, /customActions = /);
  assert.match(swift, /LongPressGesture\(/);
  assert.match(kotlin, /longPressTimeoutMillis/);
  assert.match(swift, /\.accessibilityHidden\(!isOpen\)/);
  assert.match(kotlin, /if \(!open\) clearAndSetSemantics \{ \}|clearAndSetSemantics \{ \}/);
  assert.match(swift, /leading \+ trailing/);
  assert.match(kotlin, /leading \+ trailing/);
});

test('one row is open at a time; a press on an open row closes it and does not run the action', () => {
  assert.match(swift, /final class WerewolfListRegistry: ObservableObject/);
  assert.match(swift, /func press\(_ id: UUID, perform: \(\) -> Void\)/);
  assert.match(kotlin, /class WerewolfListRegistry/);
  assert.match(kotlin, /fun press\(id: Any, perform: \(\) -> Unit\)/);
  assert.match(swift, /werewolfRowPress/);
  assert.match(kotlin, /LocalWerewolfRowPress/);
  assert.match(swift, /closeAll\(\)/);
  assert.match(kotlin, /closeAll\(\)/);
});

// A drag that was ignored as a scroll still has to let go of the swallow a long press armed.
test('iOS releases the swallowed press whenever a row drag ends, engaged or not', () => {
  assert.match(swift, /defer \{\s+registry\.release\(rowID\)/);
  assert.doesNotMatch(swift, /if engaged \{ registry\.release/);
});

test('no full swipe commit: a drag past the tiles only reveals, with a third of the excess', () => {
  assert.doesNotMatch(code(swift).toLowerCase(), /fullswipe|commitfirst/);
  assert.doesNotMatch(code(kotlin).toLowerCase(), /fullswipe|commitfirst/);
  assert.match(swift, /\* WerewolfSwipe\.resistance/);
  assert.match(kotlin, /\* WerewolfSwipe\.resistance/);
});

test('large text is a runtime flag on both platforms', () => {
  assert.match(swift, /dynamicTypeSize\.isAccessibilitySize/);
  assert.match(kotlin, /LocalDensity\.current\.fontScale >= 1\.5f/);
});

test('the list context carries the variant, selection mode and large text', () => {
  assert.match(swift, /struct WerewolfListContext \{[\s\S]*?let cards: Bool[\s\S]*?let selectionMode: Bool/);
  assert.match(kotlin, /class WerewolfListContext\([\s\S]*?val cards: Boolean[\s\S]*?val selectionMode: Boolean/);
  assert.match(swift, /static let defaultValue = WerewolfListContext\(/);
  assert.match(kotlin, /LocalWerewolfList = compositionLocalOf/);
});

test('the focus ring can draw inside the row edge, for grouped rows in a clipped box', () => {
  assert.match(swiftModifiers, /func werewolfFocusRing<S: InsettableShape>\(_ visible: Bool, in shape: S, inside: Bool\)/);
  assert.match(swiftModifiers, /inside \?/);
  assert.match(kotlinModifiers, /inside: Boolean/);
});

test('the row style reports the pressed state to the row', () => {
  assert.match(swift, /struct WerewolfListRowStyle: ButtonStyle[\s\S]*?configuration\.isPressed/);
  assert.match(swift, /onPressedChange/);
});

test('Android swipe row does not mirror its offset a second time in RTL', () => {
  assert.match(kotlin, /\.offset \{ IntOffset\(\(state\.live \?: state\.offset\.value\)\.roundToInt\(\), 0\) \}/);
  assert.doesNotMatch(kotlin, /state\.offset\.value\)\)? \* direction\)\.roundToInt/);
});

test('a swipe row keeps the card shadow outside its clip and tells the row it is clipped', () => {
  assert.match(swift, /\.clipShape\(clipShape\)\n\s+\.werewolfOuterShadows\(list\.cards \? theme\.shadowPanel : \[\]\)/);
  assert.match(swift, /\.environment\(\\\.werewolfRowClipped, true\)/);
  assert.match(kotlin, /Box\(modifier = modifier\.then\(if \(list\.cards\) Modifier\.werewolfShadow\(theme\.shadowPanel, shape\) else Modifier\)\.clip\(shape\)\)/);
  assert.match(kotlin, /LocalWerewolfRowClipped provides true/);
});

test('android: a long press wins over the click of the row and keeps the press until the finger lifts', () => {
  const body = code(kotlin);
  const swipe = body.slice(body.indexOf('fun Modifier.werewolfSwipeActions('), body.indexOf('fun WerewolfSwipeRow('));
  assert.match(swipe, /awaitFirstDown\(requireUnconsumed = false, pass = PointerEventPass\.Initial\)/);
  assert.match(swipe, /awaitPointerEvent\(PointerEventPass\.Initial\)\s+event\.changes\.forEach \{ it\.consume\(\) \}/);
  assert.doesNotMatch(swipe, /detectTapGestures/);
  assert.doesNotMatch(body, /suppressedUntil/);
});
