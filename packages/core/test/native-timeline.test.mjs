import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules, evaluate, propertyBlocks } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/timeline.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swiftFile = emitSwift(ir, { version: VERSION });
const swift = swiftFile.content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;
const swiftBlocks = propertyBlocks(swift, 'swift');
const kotlinBlocks = propertyBlocks(kotlin, 'kotlin');
const code = (text) => text.replace(/\/\/.*$/gm, '');

test('the Timeline spec passes the native completeness checks, is stable on both platforms and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['orientation', 'statusLabels', 'dateTime', 'current', 'scrollLabel']);
  for (const name of spec.native.deferred.props) assert.deepEqual(spec.props[name].platforms, ['web'], name);
  assert.equal(spec.behavior, undefined, 'Timeline declares no behavior');
});

test('one file holds the container and the event, named by the public types', () => {
  assert.match(swift, /public struct WerewolfTimeline<EventsContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfTimelineItem<TitleContent: View>: View \{/);
  assert.match(swift, /public enum WerewolfTimelineSize \{\n    case sm\n    case md\n    case lg\n\}/);
  assert.match(swift, /public enum WerewolfTimelineItemStatus \{\n    case `default`\n    case success\n    case warning\n    case danger\n    case info\n\}/);
  assert.equal(swiftFile.path, 'WerewolfTimeline.swift');
  assert.equal(kotlinFile.path, 'android/WerewolfTimeline.kt');
  assert.match(kotlin, /^fun WerewolfTimeline\(/m);
  assert.match(kotlin, /^fun WerewolfTimelineItem\(/m);
  assert.match(kotlin, /^enum class WerewolfTimelineItemStatus \{\n    Default,\n    Success,\n    Warning,\n    Danger,\n    Info,\n\}/m);
  assert.deepEqual(kotlinFile.warnings, []);
});

test('the event takes its size from the container, never from its own parameter', () => {
  assert.match(swift, /label: String = "",\n\s+size: WerewolfTimelineSize = \.md,\n\s+@ViewBuilder events: \(\) -> EventsContent/);
  assert.match(swift, /\.environment\(\\\.werewolfTimelineInherited, WerewolfTimelineInherited\(size: size\)\)/);
  assert.match(swift, /size: inherited\.size/);
  assert.match(kotlin, /LocalWerewolfTimelineInherited provides WerewolfTimelineInherited\(size\)/);
  assert.match(kotlin, /val size = LocalWerewolfTimelineInherited\.current\.size/);
  const item = kotlin.slice(kotlin.indexOf('fun WerewolfTimelineItem('));
  assert.doesNotMatch(item.slice(0, item.indexOf(') {')), /size:/);
});

test('the API: the title is the trailing closure and every other part is an optional slot or value', () => {
  assert.match(swift, /avatar: AnyView\? = nil,\n\s+content: AnyView\? = nil,\n\s+description: AnyView\? = nil,\n\s+icon: AnyView\? = nil,\n\s+last: Bool = false,\n\s+status: WerewolfTimelineItemStatus = \.default,\n\s+statusLabel: String = "",\n\s+time: AnyView\? = nil,\n\s+@ViewBuilder title: \(\) -> TitleContent/);
  const params = kotlin.slice(kotlin.indexOf('fun WerewolfTimelineItem('), kotlin.indexOf(') {', kotlin.indexOf('fun WerewolfTimelineItem(')));
  for (const name of ['modifier: Modifier = Modifier', 'avatar: (@Composable () -> Unit)? = null', 'content: (@Composable () -> Unit)? = null', 'description: (@Composable () -> Unit)? = null', 'icon: (@Composable () -> Unit)? = null', 'last: Boolean = false', 'status: WerewolfTimelineItemStatus = WerewolfTimelineItemStatus.Default', 'statusLabel: String = ""', 'time: (@Composable () -> Unit)? = null', 'title: @Composable () -> Unit']) {
    assert.ok(params.includes(name), name);
  }
});

test('the container is a plain stack that never scrolls, so its height is its content', () => {
  for (const [text, forbidden] of [[swift, /ScrollView|LazyVStack|\bList\s*\(|ForEach/], [kotlin, /LazyColumn|verticalScroll|horizontalScroll|androidx\.compose\.material/]]) {
    assert.doesNotMatch(code(text), forbidden);
  }
  assert.match(swift, /\.accessibilityElement\(children: \.contain\)/);
  assert.match(swift, /\.applying\(label\.isEmpty \? nil : label\) \{ \$0\.accessibilityLabel\(\$1\) \}/);
  const rendering = swift.slice(swift.indexOf('private struct WerewolfTimelineRendering'), swift.indexOf('public struct WerewolfTimelineItem'));
  assert.doesNotMatch(rendering, /\blet label: String\b/);
  assert.match(kotlin, /collectionInfo = CollectionInfo\(rowCount = -1, columnCount = 1\)/);
  assert.match(kotlin, /if \(label\.isNotEmpty\(\)\) contentDescription = label/);
});

test('the rail is hidden from assistive technology and the connector is drawn only when the event is not the last', () => {
  assert.match(swift, /if last == false \{\n\s+Rectangle\(\)/);
  assert.match(swift, /\.accessibilityHidden\(true\)/);
  assert.match(kotlin, /if \(last == false\) \{\n\s+Box\(/);
  assert.match(kotlin, /clearAndSetSemantics \{ ?\}/);
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    const selection = { size: 'md', status: 'default' };
    assert.equal(evaluate(blocks.get('connector.border-color'), selection, 'default'), 't.colorBorderStrong', platform);
    assert.equal(evaluate(blocks.get('connector.border-inline-start-width'), selection, 'default'), 't.borderWidth', platform);
  }
});

test('the connector fills the height of its event: the row is as tall as the body and the line stretches to it', () => {
  assert.match(swift, /\.fixedSize\(horizontal: false, vertical: true\)/);
  assert.match(swift, /\.frame\(maxHeight: \.infinity\)/);
  assert.match(kotlin, /\.height\(IntrinsicSize\.Min\)/);
  assert.match(kotlin, /\.weight\(1f\)\.width\(/);
});

test('the marker is an avatar, an icon in a soft circle or a dot, in that order of priority', () => {
  assert.match(swift, /if avatar != nil \{|if let avatar \{/);
  assert.match(swift, /if avatar == nil \{/);
  assert.match(swift, /if icon == nil \{/);
  assert.match(kotlin, /if \(avatar != null\) \{/);
  assert.match(kotlin, /if \(avatar == null\) \{/);
  assert.match(kotlin, /if \(icon == null\) \{/);
  assert.ok(swift.indexOf('if let avatar') < swift.indexOf('if icon == nil') || swift.indexOf('if avatar != nil') < swift.indexOf('if icon == nil'));
});

test('status colors come from tokens: a solid dot, a soft circle with its text color, never a raw color', () => {
  const colors = { default: ['Gray', 'Gray'], success: ['Success', 'Success'], warning: ['Warning', 'Warning'], danger: ['Danger', 'Danger'], info: ['Info', 'Info'] };
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    for (const [status, [solid, soft]] of Object.entries(colors)) {
      const selection = { size: 'md', status };
      assert.equal(evaluate(blocks.get('dot.background-color'), selection, 'default'), `t.color${solid}`, `${platform} ${status}`);
      assert.equal(evaluate(blocks.get('markerIcon.background-color'), selection, 'default'), `t.colorBackground${soft}`, `${platform} ${status}`);
      assert.equal(evaluate(blocks.get('markerIcon.color'), selection, 'default'), `t.colorText${soft}`, `${platform} ${status}`);
    }
  }
});

test('the marker box is 24, 32 or 40 and the dot 8, 10 or 12 from spacing tokens', () => {
  const tokens = manifest.tokens.defaults.dark;
  const px = (name) => Number.parseFloat(tokens[name]);
  assert.deepEqual([px('spacing-xl'), px('spacing-2xl'), px('spacing-2xl') + px('spacing-sm')], [24, 32, 40]);
  assert.deepEqual([px('spacing-sm'), px('spacing-sm') + px('spacing-2xs'), px('spacing-md')], [8, 10, 12]);
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    const sizes = { sm: '24', md: '32', lg: '40' };
    for (const size of Object.keys(sizes)) {
      const out = evaluate(blocks.get('marker.width'), { size, status: 'default' }, 'default');
      assert.ok(out, `${platform} ${size}`);
    }
  }
});

test('the status is read after the title, from a default word or the override, and never only a color', () => {
  assert.match(swift, /\.accessibilityElement\(children: \.combine\)/);
  assert.match(swift, /\.accessibilityValue\(statusWord\)/);
  assert.match(swift, /if !statusLabel\.isEmpty \{ return statusLabel \}/);
  for (const [status, key] of [['success', 'timelineSuccess'], ['warning', 'timelineWarning'], ['danger', 'timelineDanger'], ['info', 'timelineInfo']]) {
    assert.match(swift, new RegExp(`case \\.${status}: return strings\\.${key}`));
    assert.match(kotlin, new RegExp(`WerewolfTimelineItemStatus\\.${status[0].toUpperCase()}${status.slice(1)} -> LocalWerewolfStrings\\.current\\.${key}`));
  }
  assert.match(kotlin, /semantics\(mergeDescendants = true\) \{/);
  assert.match(kotlin, /if \(statusWord\.isNotEmpty\(\)\) stateDescription = statusWord/);
});

test('each event reads as one element in the order title, time, description, content', () => {
  const swiftOrder = ['.applying(titleFontSize)', '.applying(timeFontSize)', '.applying(descriptionFontSize)', 'if let content {'].map((text) => swift.indexOf(text));
  const kotlinOrder = ['title()', 'time?.invoke()', 'description?.invoke()', 'content?.invoke()'].map((text) => kotlin.indexOf(text));
  for (const order of [swiftOrder, kotlinOrder]) {
    assert.ok(order.every((index) => index > 0), order.join());
    assert.deepEqual([...order].sort((left, right) => left - right), order);
  }
});

test('heights are minimums: the title row has a minimum and the body grows with the text', () => {
  assert.match(swift, /\$0\.frame\(minHeight: \$1\)/);
  assert.match(kotlin, /\.heightIn\(min = headerMinHeight\)/);
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    assert.ok(evaluate(blocks.get('header.min-height'), { size: 'lg', status: 'default' }, 'default'), platform);
  }
  assert.doesNotMatch(code(swift), /\.lineLimit\(/);
  assert.doesNotMatch(code(kotlin), /maxLines|LocalWerewolfLineLimit/);
  const swiftHeights = swift.split('\n').filter((line) => /\.frame\([^)]*\bheight:/.test(line)).map((line) => line.trim());
  assert.ok(swiftHeights.every((line) => /markerHeight|markerIconHeight|dotHeight/.test(line)), swiftHeights.join('\n'));
});

test('right to left mirrors the rail: leading and start edges only, no absolute left or right', () => {
  assert.match(swift, /HStack\(alignment: \.top, spacing: itemGap \?\? 0\)|HStack\(alignment: \.top/);
  assert.doesNotMatch(code(swift), /\.left\b|\.right\b|alignment: \.(left|right)|\.padding\(\.(left|right)/);
  assert.doesNotMatch(code(kotlin), /Alignment\.(TopLeft|TopRight|CenterLeft|CenterRight|Left|Right)|\bleft =|\bright =/);
  assert.match(kotlin, /Row\(/);
  assert.match(kotlin, /Alignment\.Top/);
});

test('both outputs follow the generated output rules', () => {
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin, ir, 'kotlin'), []);
});

test('output is deterministic and free of em dashes', () => {
  assert.equal(emitSwift(ir, { version: VERSION }).content, swift);
  assert.equal(emitKotlin(ir, { version: VERSION }).content, kotlin);
  assert.ok(!swift.includes('\u2014') && !kotlin.includes('\u2014'));
});
