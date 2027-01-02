import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chartOrderFromAlias } from '@werewolf-ui/tokens/resolve';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');
const runtime = (platform, name) => read(`../src/native/runtime/${platform}/${name}.${platform === 'ios' ? 'swift' : 'kt'}`);
const web = (name) => read(`../../../registry/werewolf/lib/chart/${name}`);
const FILES = ['WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartPalette', 'WerewolfChartFormat', 'WerewolfChartInteraction', 'WerewolfChartAccessibility', 'WerewolfPlot'];
const swift = Object.fromEntries(FILES.map((name) => [name, runtime('ios', name)]));
const kotlin = Object.fromEntries(FILES.map((name) => [name, runtime('android', name)]));
const camel = (name) => name.toLowerCase().replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
const everyRuntimeFile = (platform) => {
  const dir = new URL(`../src/native/runtime/${platform}/`, import.meta.url);
  return fs.readdirSync(dir).map((name) => [name, fs.readFileSync(new URL(name, dir), 'utf8')]);
};

test('every chart runtime file exists for both platforms, hand-written and seed independent', () => {
  for (const group of [swift, kotlin]) {
    for (const name of FILES) {
      assert.ok(group[name].length > 0, name);
      assert.match(group[name], /^\/\/ Werewolf native runtime\. Hand-written, independent of the seed\.\n/, name);
    }
  }
});

test('the palette lists color-chart-1 to color-chart-8 in the order of alias.json', () => {
  const fullAlias = JSON.parse(read('../../../tokens/alias.json'));
  const order = chartOrderFromAlias(fullAlias);
  const alias = fullAlias.color;
  assert.equal(order.length, 8);
  order.forEach((hue, index) => {
    const role = alias.chart[index + 1];
    assert.ok(role, `color-chart-${index + 1} is a public token`);
    assert.ok(alias.background.chart[index + 1], `color-background-chart-${index + 1} is a public token`);
    assert.equal(role.$value, `{color.${hue}}`, `color-chart-${index + 1} is ${hue}`);
    assert.equal(alias.background.chart[index + 1].$value, `{color.background.${hue}}`, `color-background-chart-${index + 1} is ${hue}`);
  });
  assert.ok(alias.border['chart-marker']);
  for (const [source, member] of [[swift.WerewolfChartPalette, 'theme'], [kotlin.WerewolfChartPalette, 'tokens']]) {
    for (const prefix of ['colorChart', 'colorBackgroundChart']) {
      const names = [...source.matchAll(new RegExp(`${member}\\.(${prefix}\\d)\\b`, 'g'))].map((match) => match[1]);
      assert.deepEqual(names, [1, 2, 3, 4, 5, 6, 7, 8].map((index) => `${prefix}${index}`), prefix);
    }
    assert.match(source, /colorBorderChartMarker/);
  }
  assert.match(swift.WerewolfChartPalette, /public static let count = 8/);
  assert.match(kotlin.WerewolfChartPalette, /const val COUNT = 8/);
});

test('the runtime constants equal the web geometry and plot constants', () => {
  const geometry = web('geometry.ts');
  const ported = Object.keys(JSON.parse(read('../test/fixtures/chart-geometry.json')).constants);
  const constants = Object.fromEntries([...geometry.matchAll(/^export const ([A-Z_]+) = ([\d.]+)$/gm)].filter((match) => ported.includes(match[1])).map((match) => [match[1], Number(match[2])]));
  assert.deepEqual(Object.keys(constants).sort(), [...ported].sort());
  const cartesian = web('cartesian.ts').match(/^const MARKER_RADIUS = ([\d.]+)$/m);
  const shared = web('plot-shared.ts').match(/^export const LABEL_CHARACTER = ([\d.]+)$/m);
  constants.MARKER_RADIUS = Number(cartesian[1]);
  constants.LABEL_CHARACTER = Number(shared[1]);
  for (const [name, value] of Object.entries(constants)) {
    const kotlinMatch = kotlin.WerewolfChartGeometry.match(new RegExp(`const val ${name} = ([\\d.]+)`));
    const swiftMatch = swift.WerewolfChartGeometry.match(new RegExp(`static let ${camel(name)} = ([\\d.]+)`));
    assert.ok(kotlinMatch, `Kotlin has ${name}`);
    assert.ok(swiftMatch, `Swift has ${camel(name)}`);
    assert.equal(Number(kotlinMatch[1]), value, `Kotlin ${name}`);
    assert.equal(Number(swiftMatch[1]), value, `Swift ${name}`);
  }
});

test('the dash tables and the pattern rules equal the web series identity', () => {
  const shared = web('plot-shared.ts');
  const dashes = [...shared.match(/^const DASHES = \[(.*)\]$/m)[1].matchAll(/undefined|"([^"]+)"/g)].map((match) => (match[1] ? match[1].split(' ').map(Number) : null));
  const comparison = [shared.match(/COMPARISON_DASHES = \["([^"]+)", "([^"]+)"/)].flatMap((match) => [match[1], match[2]]).map((text) => text.split(' ').map(Number)).concat(dashes.slice(2));
  assert.equal(dashes.length, 8);
  assert.equal(comparison.length, 8);
  const lists = (source, start, end) => {
    const block = source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
    return [...block.matchAll(/(?:listOf\(|\[)([\d.,\s]+)[)\]]/g)].map((match) => match[1].split(',').map((item) => Number(item.trim())));
  };
  const expectedDashes = dashes.filter(Boolean);
  const expectedComparison = comparison;
  assert.deepEqual(lists(kotlin.WerewolfChartGeometry, 'private val dashes', 'private val comparisonDashes'), expectedDashes, 'Kotlin dashes');
  assert.deepEqual(lists(kotlin.WerewolfChartGeometry, 'private val comparisonDashes', 'fun seriesDash'), expectedComparison, 'Kotlin comparison dashes');
  assert.deepEqual(lists(swift.WerewolfChartGeometry, 'private static let dashes', 'private static let comparisonDashes'), expectedDashes, 'Swift dashes');
  assert.deepEqual(lists(swift.WerewolfChartGeometry, 'private static let comparisonDashes', 'public static func seriesDash'), expectedComparison, 'Swift comparison dashes');
  assert.match(shared, /width: 6 \+ index \* 2/);
  assert.match(shared, /rotate\(\$\{index % 2 \? -45 : 45\}\)/);
  assert.match(shared, /index > 3/);
  assert.match(shared, /strokeWidth: 2/);
  assert.match(shared, /strokeWidth: 1/);
  assert.match(kotlin.WerewolfChartGeometry, /val size = 6\.0 \+ index \* 2\.0/);
  assert.match(swift.WerewolfChartGeometry, /let size = 6\.0 \+ Double\(index\) \* 2\.0/);
  for (const source of [kotlin.WerewolfChartGeometry, swift.WerewolfChartGeometry]) {
    assert.match(source, /index % 2 == 1/);
    assert.match(source, /-45\.0 else 45\.0|-45\.0 : 45\.0/);
    assert.match(source, /index > 3/);
  }
});

test('the model and the geometry are pure so they build and run without a platform toolchain', () => {
  assert.deepEqual([...swift.WerewolfChartModel.matchAll(/^import (\w+)/gm)].map((match) => match[1]), ['Foundation']);
  assert.deepEqual([...swift.WerewolfChartGeometry.matchAll(/^import (\w+)/gm)].map((match) => match[1]), ['Foundation']);
  for (const name of ['WerewolfChartModel', 'WerewolfChartGeometry']) {
    const imports = [...kotlin[name].matchAll(/^import ([\w.]+)/gm)].map((match) => match[1]);
    assert.ok(imports.every((item) => item.startsWith('kotlin.')), `${name} imports only kotlin`);
  }
});

test('the public names exist on both platforms', () => {
  for (const name of ['WerewolfPlot', 'WerewolfChartPalette', 'WerewolfScrub', 'WerewolfChartModel', 'WerewolfChartGeometry', 'WerewolfChartFormat']) {
    assert.ok(Object.values(swift).some((code) => new RegExp(`public (struct|enum) ${name}\\b`).test(code)), `Swift ${name}`);
    assert.ok(Object.values(kotlin).some((code) => new RegExp(`(object|class|fun) ${name}\\b`).test(code)), `Kotlin ${name}`);
  }
  assert.match(swift.WerewolfChartAccessibility, /accessibilityChartDescriptor\(/);
  assert.match(swift.WerewolfChartAccessibility, /AXChartDescriptorRepresentable/);
  assert.match(swift.WerewolfChartAccessibility, /accessibilityAdjustableAction/);
  assert.match(swift.WerewolfChartAccessibility, /accessibilityAction\(\.escape\)/);
  assert.match(kotlin.WerewolfChartAccessibility, /progressBarRangeInfo/);
  assert.match(kotlin.WerewolfChartAccessibility, /setProgress/);
  assert.match(kotlin.WerewolfChartAccessibility, /customActions/);
  assert.match(kotlin.WerewolfChartAccessibility, /LiveRegionMode\.Polite/);
});

test('nothing on a data path traps', () => {
  for (const [name, code] of Object.entries(swift)) {
    const stripped = code.replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(stripped, /\bfatalError\b|\bprecondition(Failure)?\(|\bassert\(|try!|\bas!/, `Swift ${name}`);
  }
  for (const [name, code] of Object.entries(kotlin)) {
    const stripped = code.replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(stripped, /!!|\berror\(|\brequire\(|\bcheck\(|\bthrow\b|\bTODO\(/, `Kotlin ${name}`);
  }
  const clamp = swift.WerewolfChartGeometry.match(/static func clampedInt[\s\S]*?\n    }\n/)[0];
  const conversions = [...swift.WerewolfChartGeometry.matchAll(/\bInt\((?!\))/g)];
  assert.equal(conversions.length, (clamp.match(/\bInt\(/g) ?? []).length, 'a Double becomes an Int only through clampedInt');
});

test('the scrub claims horizontal movement only and ignores a vertical first movement', () => {
  assert.match(swift.WerewolfChartInteraction, /DragGesture\(minimumDistance: WerewolfScrub\.slop/);
  assert.match(swift.WerewolfChartInteraction, /abs\(value\.translation\.height\) > abs\(value\.translation\.width\)/);
  assert.match(swift.WerewolfChartInteraction, /SpatialTapGesture\(\)/);
  assert.match(swift.WerewolfChartInteraction, /simultaneousGesture/);
  assert.doesNotMatch(swift.WerewolfChartInteraction, /highPriorityGesture|\.gesture\(drag/);
  assert.match(kotlin.WerewolfChartInteraction, /detectHorizontalDragGestures/);
  assert.match(kotlin.WerewolfChartInteraction, /detectTapGestures/);
  assert.doesNotMatch(kotlin.WerewolfChartInteraction, /detectDragGestures|detectVerticalDragGestures|detectTransformGestures|awaitPointerEventScope/);
});

test('release leaves the readout pinned, and clear-on-lift is one constant', () => {
  assert.match(swift.WerewolfChartInteraction, /public static let clearOnLift = false/);
  assert.match(kotlin.WerewolfChartInteraction, /const val CLEAR_ON_LIFT = false/);
  assert.match(swift.WerewolfChartInteraction, /if WerewolfScrub\.clearOnLift \{ inspected = nil \}/);
  assert.match(kotlin.WerewolfChartInteraction, /if \(WerewolfScrub\.CLEAR_ON_LIFT\) currentOnInspect\(null\)/);
  assert.match(swift.WerewolfChartInteraction, /inspected = inspected == target \? nil : target/);
  assert.match(kotlin.WerewolfChartInteraction, /currentOnInspect\(if \(row == currentInspected\) null else row\)/);
});

test('the scrub haptic is the only haptic in the runtime, and it goes through the two named APIs', () => {
  const swiftHaptics = /UI(Selection|Impact|Notification)FeedbackGenerator|CHHapticEngine|sensoryFeedback|AudioServicesPlaySystemSound/;
  const kotlinHaptics = /performHapticFeedback|HapticFeedbackType|Vibrator|VibrationEffect|LocalHapticFeedback/;
  for (const [name, code] of everyRuntimeFile('ios')) {
    if (name === 'WerewolfChartInteraction.swift') continue;
    assert.doesNotMatch(code, swiftHaptics, `Swift ${name}`);
  }
  for (const [name, code] of everyRuntimeFile('android')) {
    if (name === 'WerewolfChartInteraction.kt' || name === 'WerewolfContextMenuRuntime.kt' || name === 'WerewolfMessageActionsRuntime.kt') continue;
    assert.doesNotMatch(code, kotlinHaptics, `Kotlin ${name}`);
  }
  assert.deepEqual([...swift.WerewolfChartInteraction.matchAll(new RegExp(swiftHaptics.source, 'g'))].map((match) => match[0]), ['UISelectionFeedbackGenerator']);
  assert.deepEqual([...new Set([...kotlin.WerewolfChartInteraction.matchAll(/HapticFeedbackType\.\w+|LocalHapticFeedback|performHapticFeedback/g)].map((match) => match[0]))].sort(), ['HapticFeedbackType.TextHandleMove', 'LocalHapticFeedback', 'performHapticFeedback']);
  assert.match(swift.WerewolfChartInteraction, /hapticThrottle: TimeInterval = 0\.05/);
  assert.match(kotlin.WerewolfChartInteraction, /HAPTIC_THROTTLE_MS = 50L/);
  assert.match(swift.WerewolfChartInteraction, /if haptics \{/);
  assert.match(kotlin.WerewolfChartInteraction, /if \(haptics && WerewolfScrub\.shouldTick/);
  for (const [name, code] of everyRuntimeFile('ios').concat(everyRuntimeFile('android'))) {
    assert.doesNotMatch(code, /taps? that pins? (gives|makes) a tick/i, name);
  }
});

test('no generator emits a haptic', () => {
  for (const path of ['../src/native/swift/emit.mjs', '../src/native/kotlin/emit.mjs']) {
    assert.doesNotMatch(read(path), /FeedbackGenerator|performHapticFeedback|HapticFeedbackType|sensoryFeedback/);
  }
});

test('the plot animates nothing and uses no chart framework or component library', () => {
  for (const [name, code] of Object.entries(swift)) {
    assert.doesNotMatch(code, /^import Charts/m, name);
    assert.doesNotMatch(code, /\.animation\(|withAnimation|\.transition\(|\.matchedGeometryEffect/, `Swift ${name}`);
  }
  for (const [name, code] of Object.entries(kotlin)) {
    assert.doesNotMatch(code, /vico|mpandroidchart|androidx\.compose\.material|animate\w*AsState|Animatable|animateContentSize|tween\(|spring\(/i, `Kotlin ${name}`);
  }
});

test('every color on the canvas comes from the tokens, and text is never drawn on a series fill', () => {
  for (const [name, code] of [...Object.entries(swift), ...Object.entries(kotlin)]) {
    assert.doesNotMatch(code, /Color\.(red|green|blue|white|black|gray|orange)\b|Color\(0x|Color\((red|\.sRGB)|\.white\b|\.black\b/, name);
  }
  assert.match(swift.WerewolfPlot, /theme\.colorBorderStrong/);
  assert.match(kotlin.WerewolfPlot, /tokens\.colorBorderStrong/);
  assert.match(swift.WerewolfPlot, /colorTextSecondary/);
  assert.match(kotlin.WerewolfPlot, /colorTextSecondary/);
});

test('the native gate runs the vectors and the unit tests when the toolchain is there, from the repository fixtures only', () => {
  const gate = read('../../../scripts/native-gate.mjs');
  assert.match(gate, /ios: chart vectors passed/);
  assert.match(gate, /android: testDebugUnitTest passed/);
  assert.match(gate, /const parity = iosRoot === defaultIosRoot && androidRoot === defaultAndroidRoot/);
  assert.match(read('../../cli/consumers/native/android/build.gradle.kts'), /testImplementation\("junit:junit:4\.13\.2"\)/);
  assert.ok(fs.existsSync(new URL('../../cli/consumers/native/ios/Tests/ChartVectors/main.swift', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../../cli/consumers/native/android/src/test/kotlin/dev/werewolfui/runtime/WerewolfChartVectorsTest.kt', import.meta.url)));
});
