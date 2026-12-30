import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { splitSelect } from '../src/native/mapping/select.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const read = (relative) => readFileSync(new URL(relative, import.meta.url), 'utf8');
const spec = JSON.parse(read('../../../components/bottom-nav.spec.json'));
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const swiftModifiers = read('../src/native/runtime/ios/WerewolfModifiers.swift');
const kotlinModifiers = read('../src/native/runtime/android/WerewolfModifiers.kt');

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the BottomNav spec passes the native completeness checks and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.deferred.props].sort(), ['active', 'asChild', 'href', 'material', 'onClick', 'value']);
  assert.deepEqual(spec.native.deferred.effects, ['android:glass']);
  assert.deepEqual(spec.native.deferred.bindings, ['z-index', 'item.background-color']);
  assert.deepEqual(spec.behavior.select, { prop: 'selectedValue', itemProp: 'destination', event: 'onSelect', item: 'item', indicator: 'indicator' });
});

test('a deferred effect names a platform and an effect', () => {
  const broken = structuredClone(spec);
  broken.native.deferred.effects = ['glass'];
  assert.throws(() => checkNativeSpec(broken, options), /platform:name/);
});

test('selectedValue and onSelect replace the web value, and the web only props are not on native', () => {
  for (const name of ['selectedValue', 'onSelect', 'destination']) assert.deepEqual(spec.props[name].platforms, ['ios', 'android'], name);
  for (const name of ['value', 'href', 'active', 'asChild', 'onClick']) assert.deepEqual(spec.props[name].platforms, ['web'], name);
});

test('the safe area belongs to the host and the selected fill belongs to the indicator, so neither is a native binding', () => {
  const ir = resolveSpec(spec, options);
  const bound = new Set(ir.combinations.flatMap(row => row.bindings.map(binding => `${binding.part}.${binding.property}`)));
  assert.ok(!bound.has('root.padding-bottom'));
  assert.ok(!bound.has('item.background-color'));
  assert.ok(bound.has('indicator.overlay'));
  assert.ok(bound.has('list.margin-bottom'));
});

test('the group and the destination split by the select behavior, with the destination named by itemProp', () => {
  const { select, group, item } = splitSelect(resolveSpec(spec, options));
  assert.equal(select.itemProp, 'destination');
  assert.ok('destination' in item.props && !('destination' in group.props));
  assert.ok('selectedValue' in group.props && !('selectedValue' in item.props));
});

test('swift: the active destination shows activeIcon and carries the selected trait', () => {
  const { swift } = emitted();
  assert.match(swift, /\(selected \? activeIcon : icon\)/);
  assert.match(swift, /\.accessibilityAddTraits\(selected \? \.isSelected : \[\]\)/);
  assert.match(swift, /private var selected: Bool \{ navigation\.value == destination \}/);
  assert.match(swift, /Button\(action: \{ navigation\.select\(destination\) \}\)/);
});

test('compose: the active destination shows activeIcon and is selectable with the tab role and selected set', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /if \(selected\) activeIcon\(\) else icon\(\)/);
  assert.match(code, /selected = selected,/);
  assert.match(code, /role = Role\.Tab,/);
  assert.match(code, /fun RowScope\.WerewolfBottomNavItem\(/);
});

test('swift: a count above zero shows the danger badge with its own text color, zero hides it, and the name is read through countLabel', () => {
  const { swift } = emitted();
  assert.match(swift, /if count > 0 \{/);
  assert.match(swift, /return t\.colorDanger/);
  assert.match(swift, /return t\.colorTextOnDanger/);
  assert.match(swift, /count > 0 \? navigation\.countLabel\(label, count\) : dot \? navigation\.dotLabel\(label\) : label/);
  assert.match(swift, /\.accessibilityLabel\(accessibleName\)/);
  assert.match(swift, /countLabel: \(\(String, Int\) -> String\)\? = nil,/);
  assert.match(swift, /strings\.format\(strings\.bottomNavCount, \["label": itemLabel, "count": "\\\(count\)"\]\)/);
});

test('compose: a count above zero shows the danger badge with its own text color, zero hides it, and the name is read through countLabel', () => {
  const { kotlin } = emitted();
  const code = kotlin.content;
  assert.match(code, /if \(count > 0\) \{/);
  assert.match(code, /val badgeBackgroundColor = t\.colorDanger/);
  assert.match(code, /val badgeColor = t\.colorTextOnDanger/);
  assert.match(code, /if \(count > 0\) navigation\.countLabel\(label, count\) else if \(dot\) navigation\.dotLabel\(label\) else label/);
  assert.match(code, /contentDescription = accessibleName/);
});

test('the count hangs from the start side of the icon and takes no room, so a wider one grows away from it', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.overlay\(alignment: \.topLeading\) \{\n\s+if count > 0 \{[\s\S]*?\.fixedSize\(\)\n\s+\.offset\(x: t\.spacingXs \* 3, y: -t\.spacingXs \* 2\)/);
  assert.match(kotlin.content, /\.align\(Alignment\.TopStart\)\n\s+\.werewolfHungAt\(start = t\.spacingXs \* 3, top = -t\.spacingXs \* 2\)/);
});

test('swift: a count beats the dot, both in what is drawn and in the name that is read', () => {
  const { swift } = emitted();
  assert.match(swift, /if count == 0 && dot \{\n\s+Circle\(\)/);
  assert.match(swift, /dot: Bool = false/);
  assert.match(swift, /dotLabel: \(\(String\) -> String\)\? = nil,/);
  assert.match(swift, /strings\.format\(strings\.bottomNavDot, \["label": itemLabel\]\)/);
  assert.match(swift, /return t\.colorDanger/);
});

test('compose: a count beats the dot, both in what is drawn and in the name that is read', () => {
  const { kotlin } = emitted();
  const code = kotlin.content;
  assert.match(code, /if \(count > 0\) \{[\s\S]*?\} else if \(dot\) \{/);
  assert.match(code, /dot: Boolean = false/);
  assert.match(code, /dotLabel: \(String\) -> String = LocalWerewolfStrings\.current\.let \{ strings -> \{ itemLabel -> strings\.bottomNavDot\.replace\("\{label\}", itemLabel\) \} \}/);
  assert.match(code, /val dotBackgroundColor = t\.colorDanger/);
});

test('every destination has the hit area, and its height is a minimum so the largest text grows it', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfHitArea\(\)/);
  assert.match(swift, /\.frame\(minHeight: \$1\)/);
  assert.doesNotMatch(swift, /\.frame\(height:/);
  assert.doesNotMatch(swift, /minimumScaleFactor/);
  assert.match(kotlin.content, /\.werewolfHitArea\(\)/);
  assert.match(kotlin.content, /\.heightIn\(min = itemMinHeight\)/);
  assert.doesNotMatch(kotlin.content, /\.height\(/);
});

test('the bar rejects fewer than 3 or more than 5 destinations, in debug and in release', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfRequireBarItems\(\)/);
  assert.match(swiftModifiers, /precondition\(\(3\.\.\.5\)\.contains\(/);
  assert.match(kotlin.content, /SideEffect \{ werewolfRequireBarItems\(destinations\.size\) \}/);
  assert.match(kotlin.content, /DisposableEffect\(destination\)/);
  assert.match(kotlinModifiers, /fun werewolfRequireBarItems\(count: Int\)/);
  assert.match(kotlinModifiers, /require\(count in 3\.\.5\)/);
});

test('the capsule reports its height and the gap below it as the bottom inset', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfMeasuredBottomInset\(margin: listMarginBottom \?\? 0\)/);
  assert.match(swiftModifiers, /preference\(key: WerewolfBottomInsetKey\.self, value: proxy\.size\.height \+ margin\)/);
  assert.match(swift, /\.applying\(listMarginBottom\) \{ \$0\.padding\(\.bottom, \$1\) \}/);
  assert.match(kotlin.content, /\.padding\(bottom = listMarginBottom\)\n\s+\.werewolfReportBottomInset\(listMarginBottom\)/);
  assert.match(kotlinModifiers, /LocalWerewolfBottomInsetReporter\.current/);
  assert.match(kotlinModifiers, /report\(with\(density\) \{ size\.height\.toDp\(\) \} \+ margin\)/);
});

test('ios: the capsule is glass over a system blur, and Reduce Transparency draws the solid surface', () => {
  const { swift } = emitted();
  assert.match(swift, /\.werewolfGlass\(in: listShape, fill: listBackgroundColor \?\? \.clear\)/);
  assert.match(swift, /return t\.colorBackgroundMaterialChrome/);
  assert.match(swiftModifiers, /accessibilityReduceTransparency/);
  assert.match(swiftModifiers, /\.ultraThinMaterial/);
  const solid = swiftModifiers.slice(swiftModifiers.indexOf('if reduceTransparency {'));
  assert.match(solid.slice(0, solid.indexOf('} else {')), /theme\.colorBackgroundSurface/);
  assert.doesNotMatch(solid.slice(0, solid.indexOf('} else {')), /ultraThinMaterial|colorBorderMaterialEdge/);
});

test('ios: from iOS 26 the capsule is the system Liquid Glass, and older systems keep the blur recipe', () => {
  const glass = swiftModifiers.slice(swiftModifiers.indexOf('struct WerewolfGlassModifier'));
  const body = glass.slice(0, glass.indexOf('\n}\n'));
  const liquid = body.slice(body.indexOf('if #available(iOS 26.0, *) {'));
  assert.ok(body.indexOf('if reduceTransparency {') < body.indexOf('#available(iOS 26.0, *)'), 'Reduce Transparency wins over Liquid Glass');
  assert.match(liquid.slice(0, liquid.indexOf('} else {')), /content\.glassEffect\(\.regular, in: shape\)/);
  // glassEffect is only in the iOS 26 SDK, so the branch also needs a compiler check to build on Xcode 15 and 16.
  assert.ok(body.indexOf('#if compiler(>=6.2)') < body.indexOf('glassEffect'), 'glassEffect sits behind #if compiler(>=6.2)');
  assert.match(body.slice(body.indexOf('#else')), /material\(content\)/);
  assert.match(glass, /private func material\(_ content: Content\) -> some View \{[\s\S]*?\.ultraThinMaterial/);
});

test('android: the capsule is the solid surface fill for now, and neither the blur spike nor its flag is used', () => {
  const { kotlin } = emitted();
  assert.match(kotlin.content, /\.werewolfGlass\(listShape, listBackgroundColor\)/);
  const helper = kotlinModifiers.slice(kotlinModifiers.indexOf('fun Modifier.werewolfGlass'));
  assert.match(helper.slice(0, helper.indexOf('}')), /theme\.colorBackgroundSurface/);
  assert.doesNotMatch(kotlin.content, /BackdropBlur|backdropBlur|RenderEffect/);
  assert.doesNotMatch(kotlinModifiers, /BackdropBlur|backdropBlur|RenderEffect/);
});

test('the indicator slides over durationSeat and is dropped under reduce motion', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfSelectionIndicator\(selected: selectedValue, fill: indicatorOverlay \?\? \.clear, in: indicatorShape, animation: indicatorAnimation, overhang: max\(0, \(listPaddingInline \?\? 0\) - \(listPaddingBlock \?\? 0\)\), inset: listPaddingBlock \?\? 0\)/);
  assert.match(swift, /indicatorTransitionDuration\.flatMap \{ motion\.animation\(easing, duration: \$0\) \}/);
  assert.match(swift, /return t\.durationSeat/);
  assert.match(swiftModifiers, /reduced \? nil : \.timingCurve/);
  assert.match(kotlin.content, /animationSpec = if \(reduced \|\| !placed\) snap\(\) else tween\(durationMillis = indicatorTransitionDuration, easing = indicatorTransitionTimingFunction\.toCubicBezierEasing\(\)\)/);
  assert.match(kotlin.content, /val indicatorTransitionDuration = t\.durationSeatMs/);
});

test('the destinations are equal width and the labels can be hidden but stay in the accessible name', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.frame\(maxWidth: \.infinity\)/);
  assert.match(swift, /if showLabels \{/);
  assert.match(kotlin.content, /\.weight\(1f\)/);
  assert.match(kotlin.content, /if \(navigation\.showLabels\) \{/);
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});

test('hover and press draw no overlay; hover recolors the label and icon unless selected', () => {
  assert.equal(spec.tokens.states.hover.item, undefined);
  assert.deepEqual(spec.tokens.states.hover.label, { color: 'color-text-primary' });
  assert.deepEqual(spec.tokens.states.hover.icon, { color: 'color-icon-primary' });
  assert.deepEqual(spec.tokens.states.pressed.item, { scale: 'scale-pressed' });
  const { swift, kotlin } = emitted();
  for (const source of [swift, kotlin.content]) {
    assert.doesNotMatch(source, /colorOverlayHover/);
    // selected is checked before hover for the label color
    const label = source.slice(source.indexOf('werewolf:property=label.color'));
    assert.ok(label.indexOf('werewolf:state=selected') !== -1, 'selected recolors the label');
    assert.ok(label.indexOf('werewolf:state=selected') < label.indexOf('werewolf:state=hover'), 'selected wins over hover');
    const both = label.slice(label.indexOf('werewolf:state=selected+hover'), label.indexOf('werewolf:state=hover\n'));
    assert.match(both, /colorTextPrimary/, 'a hovered selected item keeps its selected label color');
  }
});
