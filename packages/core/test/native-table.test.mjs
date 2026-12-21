import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const read = (relative) => readFileSync(new URL(relative, import.meta.url), 'utf8');
const manifest = JSON.parse(read('../data/manifest.json'));
const spec = JSON.parse(read('../../../components/table.spec.json'));
const listSwift = read('./golden/ios/WerewolfList.swift');
const iosRuntime = read('../src/native/runtime/ios/WerewolfTableRuntime.swift');
const androidRuntime = read('../src/native/runtime/android/WerewolfTableRuntime.kt');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the Table spec passes the native checks, is stable and composes list, sheet, empty-state and button', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual([...spec.native.requires].sort(), ['button', 'empty-state', 'list', 'sheet']);
});

test('every web grid part and prop is deferred on native, and only the grid is', () => {
  const { deferred } = spec.native;
  assert.deepEqual([...deferred.parts].sort(), ['actions', 'caption', 'cell', 'footer', 'head', 'header', 'icon', 'row', 'rowSelect', 'selectAll', 'selection', 'sort', 'toolbar']);
  assert.deepEqual([...deferred.props].sort(), ['align', 'colSpan', 'defaultValue', 'fit', 'max', 'numeric', 'onSort', 'onValueChange', 'selected', 'sortDirection', 'value']);
  const native = Object.entries(spec.props).filter(([, prop]) => !prop.platforms || prop.platforms.includes('ios'));
  assert.deepEqual(native.map(([name]) => name).filter((name) => !deferred.props.includes(name)).sort(), ['content', 'empty', 'isEmpty', 'label', 'pending', 'pendingLabel', 'selectionBar', 'selectionMode']);
  const anatomy = Object.keys(spec.anatomy);
  for (const part of deferred.parts) assert.ok(anatomy.includes(part), part);
});

test('no new vocabulary beyond the records behavior: no new kind, glyph or binding role', () => {
  const kinds = new Set();
  const visit = (node) => {
    kinds.add(node.kind);
    for (const child of node.children ?? []) visit(child);
  };
  visit(spec.structure.root);
  assert.deepEqual([...kinds].sort(), ['box', 'slot']);
  assert.deepEqual(Object.keys(spec.behavior), ['records']);
});

test('swift: WerewolfTable has the addendum signature and a second init without a selection bar', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfTable<Content: View, EmptyContent: View, SelectionBarContent: View>: View \{/);
  assert.match(swift, /public init\(\s+label: String,\s+pending: Bool = false,\s+pendingLabel: String\? = nil,\s+isEmpty: Bool = false,\s+selectionMode: Bool = false,\s+@ViewBuilder empty: \(\) -> EmptyContent,\s+@ViewBuilder selectionBar: \(\) -> SelectionBarContent,\s+@ViewBuilder content: \(\) -> Content\s+\)/);
  assert.match(swift, /extension WerewolfTable where SelectionBarContent == EmptyView \{\s+public init\(\s+label: String,\s+pending: Bool = false,\s+pendingLabel: String\? = nil,\s+isEmpty: Bool = false,\s+selectionMode: Bool = false,\s+@ViewBuilder empty: \(\) -> EmptyContent,\s+@ViewBuilder content: \(\) -> Content\s+\)/);
});

test('compose: WerewolfTable has the addendum signature with content as the trailing ColumnScope lambda', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  assert.match(kotlin.content, /fun WerewolfTable\(\s+label: String,\s+modifier: Modifier = Modifier,\s+pending: Boolean = false,\s+pendingLabel: String = LocalWerewolfStrings\.current\.loading,\s+isEmpty: Boolean = false,\s+selectionMode: Boolean = false,\s+selectionBar: \(@Composable RowScope\.\(\) -> Unit\)\? = null,\s+empty: @Composable \(\) -> Unit,\s+content: @Composable ColumnScope\.\(\) -> Unit,\s+\) \{/);
});

test('pending keeps the rows on screen, dims and marks busy through the runtime, which follows reduce motion', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfPending\(pending, label: pendingLabel \?\? strings\.loading\)/);
  assert.match(kotlin.content, /\.werewolfPending\(pending, pendingLabel\)/);
  for (const source of [swift, kotlin.content]) {
    assert.doesNotMatch(source, /Spinner|Skeleton|opacityPending/);
    assert.match(source, /isEmpty/);
  }
  assert.match(iosRuntime, /motion\.animation\(theme\.easeStandard, duration: theme\.durationMedium\)/);
  assert.match(androidRuntime, /if \(reduced\) snap\(\) else tween\(durationMillis = theme\.durationMediumMs/);
  assert.match(iosRuntime, /\.opacity\(pending \? theme\.opacityPending : 1\)/);
  assert.match(androidRuntime, /theme\.opacityPending/);
});

test('the rows scroll inside the table, so the empty state replaces them without moving the region', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /ScrollView \{\s+VStack\(spacing: 0\) \{\s+if isEmpty \{/);
  assert.match(kotlin.content, /\.verticalScroll\(rememberScrollState\(\)\)/);
  assert.match(kotlin.content, /if \(isEmpty\) \{/);
});

test('the selection bar is pinned above the bottom inset and the safe area, with room kept for the last row', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /@Environment\(\\\.werewolfBottomInset\) private var bottomInset/);
  assert.match(swift, /ZStack\(alignment: \.bottom\)/);
  assert.match(swift, /if selectionMode, let selectionBar \{/);
  assert.match(swift, /\.padding\(\.bottom, bottomInset \+ /);
  assert.match(swift, /\.werewolfMeasure\(\$barSize\)/);
  assert.match(swift, /\.padding\(\.bottom, showsBar \? barSize\.height \+ bottomInset \+ /);
  assert.match(kotlin.content, /val bottomInset = LocalWerewolfBottomInset\.current/);
  assert.match(kotlin.content, /WindowInsets\.navigationBars\.getBottom\(this\)\.toDp\(\)/);
  assert.match(kotlin.content, /val effectiveBottomInset = if \(bottomInset > 0\.dp\) bottomInset else navBarBottom/);
  assert.match(kotlin.content, /bottom = effectiveBottomInset \+ /);
  assert.match(kotlin.content, /\.onSizeChanged \{ barHeight = with\(density\) \{ it\.height\.toDp\(\) \} \}/);
  assert.match(kotlin.content, /\.padding\(bottom = if \(showsBar\) barHeight \+ effectiveBottomInset \+ /);
  assert.match(kotlin.content, /align\(Alignment\.BottomCenter\)/);
});

test('the bar arrives through the runtime, which is instant under reduce motion', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.werewolfBarArrival\(showsBar\)/);
  assert.match(kotlin.content, /WerewolfBarArrival\(shown = showsBar/);
  assert.match(iosRuntime, /public func werewolfBarArrival\(_ shown: Bool\) -> some View/);
  assert.match(iosRuntime, /motion\.animation\(theme\.easeEnter, duration: theme\.durationMedium\)/);
  assert.match(androidRuntime, /fun WerewolfBarArrival\(/);
  assert.match(androidRuntime, /if \(reduced\) EnterTransition\.None else/);
  assert.match(androidRuntime, /if \(reduced\) ExitTransition\.None else/);
});

test('accessibility: the region is named by label, rows keep their own roles and the bar says nothing twice', () => {
  const { swift, kotlin } = emitted();
  assert.match(swift, /\.accessibilityElement\(children: \.contain\)\s+\.accessibilityLabel\(label\)/);
  assert.match(kotlin.content, /\.semantics \{ contentDescription = label \}/);
  assert.doesNotMatch(swift, /accessibilityHidden|\.ignore/);
  assert.doesNotMatch(kotlin.content, /clearAndSetSemantics|hideFromAccessibility/);
});

test('row heights are minimums owned by the list item, never fixed by the table', () => {
  const { swift, kotlin } = emitted();
  assert.match(listSwift, /\.frame\(minHeight: /);
  for (const source of [swift, kotlin.content]) {
    assert.doesNotMatch(source, /\.frame\(height:|\.height\(|\.size\(/);
    assert.doesNotMatch(source, /lineLimit|maxLines/);
  }
});

test('right to left: the table only uses symmetric and logical edges', () => {
  const { swift, kotlin } = emitted();
  assert.doesNotMatch(swift, /\.left\b|\.right\b|\.offset\(x:|layoutDirection/);
  assert.doesNotMatch(kotlin.content, /absolutePadding|absoluteOffset|Alignment\.(?:Top|Bottom)?(?:Left|Right)/);
  assert.doesNotMatch(kotlin.content, /\.offset\(x/);
});

test('both outputs pass the output rules and import no Compose component library', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
  assert.doesNotMatch(kotlin.content, /androidx\.compose\.material/);
  assert.doesNotMatch(swift, /UIKit|#if canImport/);
});

test('the docs say the empty slot replaces the rows and the grid is deferred, with swift and kotlin examples for each', () => {
  assert.deepEqual(spec.native.examples.map((example) => example.title), ['Records list', 'Sort in a Sheet', 'Selection bar']);
  for (const example of spec.native.examples) {
    assert.ok(example.swift && example.kotlin, example.title);
    const dash = String.fromCharCode(0x2014);
    assert.ok(!example.swift.includes(dash) && !example.kotlin.includes(dash), example.title);
  }
});

test('the spec schema accepts a hyphenated component name in native.requires', () => {
  const schema = JSON.parse(read('../../../components/spec.schema.json'));
  const items = schema.properties.native.properties.requires.items;
  assert.ok(new RegExp(items.pattern).test('empty-state'));
  assert.ok(new RegExp(items.pattern).test('list'));
  assert.ok(!new RegExp(items.pattern).test('Empty State'));
});

const iosGallery = read('../../cli/consumers/native/ios/Sources/Gallery.swift');
const androidGallery = read('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/gallery/Gallery.kt');

test('both galleries show a records list with status badges, search, filters in a Sheet, a row menu, long press, selection, empty and pending', () => {
  for (const [name, source] of [['ios', iosGallery], ['android', androidGallery]]) {
    assert.match(source, /\/\/ werewolf:gallery=table\b/, name);
    for (const word of ['WerewolfTable', 'WerewolfBadge', 'WerewolfInput', 'WerewolfSheet', 'WerewolfDropdownMenu', 'WerewolfContextMenu', 'WerewolfEmptyState', 'WerewolfList', 'Select all', 'No customers found', 'Filters', 'pending']) {
      assert.ok(source.includes(word), `${name} ${word}`);
    }
    assert.match(source, /selectionMode = picking|selectionMode: picking/, name);
    assert.match(source, /isEmpty = visible\.isEmpty\(\)|isEmpty: visible\.isEmpty/, name);
    assert.match(source, /pending = pending|pending: pending/, name);
  }
  assert.match(iosGallery, /TableGallery\(\)\n/);
  assert.match(androidGallery, /TableGallery\(\)\n/);
});

test('the galleries give the table a bounded height, because it scrolls its own rows', () => {
  assert.match(iosGallery, /\.frame\(height: theme\.sizePanelSm\)/);
  assert.match(androidGallery, /modifier = Modifier\.height\(theme\.sizePanelSm\)/);
});
