import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules, evaluate, propertyBlocks } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/list.spec.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';
const ir = resolveSpec(spec, options);
const swift = emitSwift(ir, { version: VERSION }).content;
const kotlinFile = emitKotlin(ir, { version: VERSION });
const kotlin = kotlinFile.content;

test('the List spec passes the native completeness checks and defers only href', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.deepEqual(spec.native.deferred.props, ['href']);
  assert.deepEqual(spec.props.href.platforms, ['web']);
  assert.equal(spec.behavior, undefined, 'List declares no behavior');
});

test('one file holds the container and the row, named by the public types', () => {
  assert.match(swift, /public struct WerewolfList<ContentContent: View>: View \{/);
  assert.match(swift, /public struct WerewolfListItem<TitleContent: View>: View \{/);
  assert.match(swift, /public enum WerewolfListVariant \{\n    case grouped\n    case cards\n\}/);
  assert.equal(emitSwift(ir, { version: VERSION }).path, 'WerewolfList.swift');
  assert.equal(kotlinFile.path, 'android/WerewolfList.kt');
  assert.match(kotlin, /^fun WerewolfList\(/m);
  assert.match(kotlin, /^fun WerewolfListItem\(/m);
  assert.match(kotlin, /^enum class WerewolfListVariant \{\n    Grouped,\n    Cards,\n\}/m);
  assert.deepEqual(kotlinFile.warnings, []);
});

test('the container is a plain stack: its height is its content, and it never scrolls', () => {
  for (const [text, forbidden] of [[swift, /ScrollView|LazyVStack|\bList\s*\(|\.swipeActions|ForEach/], [kotlin, /LazyColumn|verticalScroll|anchoredDraggable|androidx\.compose\.material/]]) {
    assert.doesNotMatch(text.replace(/\/\/.*$/gm, ''), forbidden);
  }
  assert.match(swift, /\.werewolfListScope\(cards: variant == \.cards, selectionMode: selectionMode\)/);
  assert.match(swift, /\.accessibilityElement\(children: \.contain\)\n\s+\.accessibilityLabel\(label\)/);
  assert.match(kotlin, /WerewolfListScope\(cards = variant == WerewolfListVariant\.Cards, selectionMode = selectionMode\)/);
  assert.match(kotlin, /collectionInfo = CollectionInfo\(rowCount = -1, columnCount = 1\)/);
  assert.match(kotlin, /contentDescription = label/);
  assert.match(kotlin, /Column\(/);
});

test('the API keeps the names of the addendum', () => {
  assert.match(swift, /label: String,\n\s+variant: WerewolfListVariant = \.grouped,\n\s+selectionMode: Bool = false,\n\s+@ViewBuilder content: \(\) -> ContentContent/);
  assert.match(swift, /action: \(\(\) -> Void\)\? = nil,\n\s+chevron: Bool = false,\n\s+leading: AnyView\? = nil,\n\s+leadingActions: \[WerewolfListAction\] = \[\],\n\s+onSelectedChange: \(\(Bool\) -> Void\)\? = nil,\n\s+selected: Bool = false,\n\s+supporting: AnyView\? = nil,\n\s+trailing: AnyView\? = nil,\n\s+trailingActions: \[WerewolfListAction\] = \[\],\n\s+@ViewBuilder title: \(\) -> TitleContent/);
  assert.match(kotlin, /label: String,\n\s+modifier: Modifier = Modifier,\n\s+variant: WerewolfListVariant = WerewolfListVariant\.Grouped,\n\s+selectionMode: Boolean = false,\n\s+content: @Composable ColumnScope\.\(\) -> Unit,/);
  assert.match(kotlin, /title: @Composable \(\) -> Unit,/);
  for (const name of ['onClick: \\(\\(\\) -> Unit\\)\\? = null', 'selected: Boolean = false', 'onSelectedChange: \\(\\(Boolean\\) -> Unit\\)\\? = null', 'enabled: Boolean = true', 'chevron: Boolean = false', 'leadingActions: List<WerewolfListAction> = emptyList\\(\\)', 'trailingActions: List<WerewolfListAction> = emptyList\\(\\)', 'leading: \\(@Composable \\(\\) -> Unit\\)\\? = null', 'supporting: \\(@Composable \\(\\) -> Unit\\)\\? = null', 'trailing: \\(@Composable \\(\\) -> Unit\\)\\? = null']) {
    assert.match(kotlin, new RegExp(name), name);
  }
});

const swiftBlocks = propertyBlocks(swift, 'swift');
const kotlinBlocks = propertyBlocks(kotlin, 'kotlin');

test('grouped draws the Card box and cards draw one box per row with the gap', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    const nil = platform === 'swift' ? 'nil' : 'null';
    const grouped = { variant: 'grouped' };
    const cards = { variant: 'cards' };
    assert.equal(evaluate(blocks.get('root.background-color'), grouped, 'default'), 't.colorBackgroundSurface', platform);
    assert.equal(evaluate(blocks.get('root.box-shadow'), grouped, 'default'), 't.shadowPanel', platform);
    assert.equal(evaluate(blocks.get('root.border-radius'), grouped, 'default'), 't.radiusContainer', platform);
    assert.equal(evaluate(blocks.get('root.background-color'), cards, 'default'), nil, platform);
    assert.equal(evaluate(blocks.get('root.gap'), cards, 'default'), 't.spacingSm', platform);
    assert.equal(evaluate(blocks.get('root.gap'), grouped, 'default'), nil, platform);
    assert.equal(evaluate(blocks.get('listItem.background-color'), cards, 'default'), 't.colorBackgroundSurface', platform);
    assert.equal(evaluate(blocks.get('listItem.box-shadow'), cards, 'default'), 't.shadowPanel', platform);
    assert.equal(evaluate(blocks.get('listItem.border-radius'), cards, 'default'), 't.radiusContainer', platform);
    assert.equal(evaluate(blocks.get('listItem.background-color'), grouped, 'default'), nil, platform);
  }
});

test('every row draws its own divider on the top edge in grouped, and none in cards', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    const nil = platform === 'swift' ? 'nil' : 'null';
    assert.equal(evaluate(blocks.get('separator.border-color'), { variant: 'grouped' }, 'default'), 't.colorBorder', platform);
    assert.equal(evaluate(blocks.get('separator.border-top-width'), { variant: 'grouped' }, 'default'), 't.borderWidth', platform);
    assert.equal(evaluate(blocks.get('separator.border-color'), { variant: 'cards' }, 'default'), nil, platform);
  }
  assert.match(swift, /if variant == \.grouped \{\n\s+Rectangle\(\)/);
  assert.match(kotlin, /if \(variant == WerewolfListVariant\.Grouped\)/);
});

test('grouped crops the first row divider inside the clip, so lines sit only between rows', () => {
  assert.match(swift, /content\n\s+\}\n\s+\.padding\(\.top, -\(separatorBorderTopWidth \?\? 0\)\)\n/);
  assert.match(kotlin, /Modifier\.clip\(rootShape\) else Modifier\)\n\s+\.then\(if \(inLayer [^\n]+rootShape\) else Modifier\)\n\s+\.werewolfCropTop\(\(separatorBorderTopWidth \?: 0\.dp\)\),\n/);
  assert.equal(swift.match(/\.padding\(\.top, -/g).length, 1);
  assert.equal(kotlin.match(/\.werewolfCropTop\(/g).length, 1);
});

test('the outer panel shadow sits outside the clip so the grouped corners keep both the clip and the drop shadow', () => {
  assert.ok(swift.indexOf('.background(rootShape.fill') < swift.indexOf('.werewolfClipped(rootShape'));
  assert.ok(swift.indexOf('.werewolfClipped(rootShape') < swift.indexOf('.applyingShadows(rootBoxShadow)'));
  assert.ok(kotlin.indexOf('.werewolfShadow(rootBoxShadow, rootShape)') < kotlin.indexOf('.clip(rootShape)'));
});

test('the row is at least the touch target tall and never a fixed height', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    assert.equal(evaluate(blocks.get('listItem.min-height'), { variant: 'grouped' }, 'default'), 't.sizeTargetMin', platform);
    assert.equal(evaluate(blocks.get('listItem.padding-inline'), { variant: 'grouped' }, 'default'), 't.spacingLg', platform);
    assert.equal(evaluate(blocks.get('listItem.padding-block'), { variant: 'grouped' }, 'default'), 't.spacingSm', platform);
    assert.equal(evaluate(blocks.get('listItem.gap'), { variant: 'grouped' }, 'default'), 't.spacingMd', platform);
  }
  assert.match(swift, /\$0\.frame\(minHeight: \$1\)/);
  assert.match(kotlin, /\.heightIn\(min = listItemMinHeight\)/);
  const swiftHeights = swift.split('\n').filter((line) => /\.frame\([^)]*\bheight:/.test(line));
  assert.deepEqual(swiftHeights.map((line) => line.trim()), ['.frame(height: separatorBorderTopWidth)', '.frame(width: chevronWidth ?? 0, height: chevronHeight ?? 0)']);
  assert.deepEqual(kotlin.split('\n').filter((line) => /\.height\(/.test(line) && !/Divider|separator/i.test(line)).map((line) => line.trim()), []);
});

test('a two-line row is 52 at the default type size and never under the touch target', () => {
  const tokens = manifest.tokens.defaults.dark;
  const px = (name) => Number.parseFloat(tokens[name]);
  const touch = Number.parseFloat(manifest.tokens.defaults.touch['size-target-min']);
  const twoLines = 2 * px('spacing-sm') + px('line-height-sm') + px('line-height-xs');
  assert.equal(twoLines, 52);
  assert.ok(twoLines >= touch);
  assert.equal(touch, 44);
});

test('color-border carries no alpha in either mode, so the divider overlap stays one line', () => {
  for (const mode of ['dark', 'light']) {
    assert.match(manifest.tokens.defaults[mode]['color-border'], /^#[0-9a-fA-F]{6}$/, mode);
  }
});

test('states: pressed, hover, selected, disabled and focus come from the spec tokens', () => {
  for (const [blocks, platform] of [[swiftBlocks, 'swift'], [kotlinBlocks, 'kotlin']]) {
    const grouped = { variant: 'grouped' };
    assert.equal(evaluate(blocks.get('listItem.overlay'), grouped, 'pressed'), 't.colorOverlayPressed', platform);
    assert.equal(evaluate(blocks.get('listItem.overlay'), grouped, 'hover'), 't.colorOverlayHover', platform);
    assert.equal(evaluate(blocks.get('listItem.background-color'), grouped, 'selected'), 't.colorBackgroundPickedTop', platform);
    assert.equal(evaluate(blocks.get('title.color'), grouped, 'selected'), 't.colorTextPrimary', platform);
    assert.equal(evaluate(blocks.get('title.color'), grouped, 'disabled'), 't.colorTextDisabled', platform);
    assert.equal(evaluate(blocks.get('leading.color'), grouped, 'disabled'), 't.colorIconDisabled', platform);
    assert.equal(evaluate(blocks.get('chevron.color'), grouped, 'disabled'), 't.colorIconDisabled', platform);
    assert.equal(evaluate(blocks.get('listItem.outline-color'), grouped, 'focus-visible'), 't.colorFocusRing', platform);
  }
});

test('the hit area is called on the pressable paths only, never on the plain row', () => {
  assert.match(swift, /struct WerewolfListItemButtonStyle: ButtonStyle \{[\s\S]*?\.werewolfHitArea\(\)/);
  const plain = swift.slice(swift.indexOf('} else {\n            WerewolfListItemRendering'));
  assert.doesNotMatch(plain.split('public struct')[0], /werewolfHitArea/);
  assert.match(kotlin, /werewolfHitArea\(\)/);
  assert.match(kotlin, /if \(pressable\) Modifier\.werewolfHitArea\(\) else Modifier/);
});

test('selection mode: the row owns the press, the checkbox is a decorative mark, the chevron is hidden', () => {
  assert.match(swift, /WerewolfCheckbox\(checked: selected, onCheckedChange: \{ _ in \}\)\n\s+\.allowsHitTesting\(false\)\n\s+\.accessibilityHidden\(true\)/);
  assert.match(swift, /rowPress \{ onSelectedChange\?\(!selected\) \}/);
  assert.match(swift, /chevron: false/);
  assert.match(swift, /\.accessibilityAddTraits\(selected \? \.isSelected : \[\]\)/);
  assert.match(kotlin, /WerewolfCheckbox\(checked = selected, onCheckedChange = \{ \}/);
  assert.match(kotlin, /clearAndSetSemantics \{ \}/);
  assert.match(kotlin, /role = Role\.Checkbox/);
  assert.match(kotlin, /if \(selectionMode\) \{/);
});

test('swipe actions go to the runtime and are skipped in selection mode', () => {
  assert.match(swift, /\.werewolfSwipeActions\(leading: list\.selectionMode \? \[\] : leadingActions, trailing: list\.selectionMode \? \[\] : trailingActions\)/);
  assert.match(kotlin, /WerewolfSwipeRow\(/);
  assert.match(kotlin, /if \(selectionMode\) emptyList\(\) else leadingActions/);
  assert.doesNotMatch(swift + kotlin, /\.swipeActions|anchoredDraggable/);
});

test('a press goes through the list so an open row closes first', () => {
  assert.match(swift, /rowPress\(action\)/);
  assert.match(kotlin, /LocalWerewolfRowPress\.current/);
});

test('android: the row reads its press inside the swipe row that provides it', () => {
  const wrap = kotlin.indexOf(') { swipe ->');
  assert.ok(wrap > 0, 'WerewolfSwipeRow content');
  assert.equal(kotlin.match(/LocalWerewolfRowPress\.current/g).length, 1);
  assert.ok(kotlin.indexOf('LocalWerewolfRowPress.current') > wrap);
  assert.ok(kotlin.indexOf('val rowInteraction') > wrap);
});

test('the title is cut at one line unless the text is large', () => {
  assert.match(swift, /\.lineLimit\(largeText \? nil : 1\)/);
  assert.match(kotlin, /LocalWerewolfLineLimit provides if \(largeText\) Int\.MAX_VALUE else 1/);
  assert.match(kotlin, /rememberLargeText\(\)/);
});

test('the chevron is the end glyph, drawn from the replaceable icons and hidden from assistive technology', () => {
  assert.match(swift, /werewolfIcons\.chevronEnd/);
  assert.match(kotlin, /LocalWerewolfIcons\.current\.chevronEnd/);
});

test('the Swift row focus ring sits inside the edge in grouped only', () => {
  assert.match(swift, /\.werewolfFocusRing\(listItemOutlineColor != nil, in: listItemFocusShape, inside: variant == \.grouped \|\| rowClipped/);
  assert.match(kotlin, /inside = focusInside/);
  assert.match(kotlin, /val focusInside = variant == WerewolfListVariant\.Grouped \|\|/);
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

test('swift: the row text ends flush, so a row with no trailing content leaves no gap on the right', () => {
  const row = swift.slice(swift.indexOf('public struct WerewolfListItem'));
  assert.match(row, /HStack\(alignment: \.center, spacing: 0\) \{\n[\s\S]*?Spacer\(minLength: 0\)\n\s+\}/);
  assert.doesNotMatch(row, /Spacer\(\)/);
});

test('swift: the flush row text keeps its full height, so wrapped text at large type sizes is not cut short', () => {
  const row = swift.slice(swift.indexOf('public struct WerewolfListItem'));
  assert.match(row, /Spacer\(minLength: 0\)\n\s+\}\n\s+\.fixedSize\(horizontal: false, vertical: true\)/);
});

test('compose: the row text takes the free width, so a row with no trailing content leaves no gap on the right', () => {
  const row = kotlin.slice(kotlin.indexOf('fun WerewolfListItem('));
  assert.match(row, /Box\(Modifier\.weight\(1f\)\) \{\n\s+Column\(/);
  assert.doesNotMatch(row, /Spacer\(Modifier\.weight\(1f\)\)/);
});

test('inside a Sheet or Dialog the panel and the card rows take a border, and keep their shadow', () => {
  assert.match(swift, /@Environment\(\\\.werewolfInLayer\) private var inLayer/);
  assert.match(swift, /strokeBorder\(inLayer \? t\.colorBorder : \.clear, lineWidth: rootBorderWidth \?\? 0\)/);
  assert.match(swift, /strokeBorder\(inLayer \? t\.colorBorder : \.clear, lineWidth: listItemBorderWidth \?\? 0\)/);
  assert.match(swift, /\.applyingShadows\(rootBoxShadow\)/);
  assert.match(kotlin, /val inLayer = LocalWerewolfInLayer\.current/);
  assert.match(kotlin, /\.then\(if \(inLayer && rootBorderWidth != null\) Modifier\.border\(rootBorderWidth, t\.colorBorder, rootShape\) else Modifier\)/);
  assert.match(kotlin, /if \(inLayer && listItemBorderWidth != null\) Modifier\.border\(listItemBorderWidth, t\.colorBorder, listItemShape\) else Modifier/);
});

test('cards are not clipped by the list, so card shadows and focus rings show in full', () => {
  assert.match(swift, /\.werewolfClipped\(rootShape, when: rootBorderRadius != nil\)/);
  assert.doesNotMatch(swift, /\.clipShape\(rootShape\)/);
  assert.match(kotlin, /\.then\(if \(rootBorderRadius != null\) Modifier\.clip\(rootShape\) else Modifier\)/);
});

test('the row focus ring follows the panel corners, so the clip cannot cut it', () => {
  assert.match(swift, /\.werewolfFocusRing\(listItemOutlineColor != nil, in: listItemFocusShape, inside: variant == \.grouped \|\| rowClipped, inset: t\.borderWidth\)/);
  assert.match(swift, /private var listItemFocusShape: some InsettableShape \{\n\s+WerewolfRoundedRectangle\(cornerRadius: t\.radiusContainer, theme: t\)/);
  assert.match(kotlin, /val focusInside = variant == WerewolfListVariant\.Grouped \|\| LocalWerewolfRowClipped\.current/);
  assert.match(kotlin, /val listItemFocusShape = if \(focusInside\) werewolfCornerShape\(t\.radiusContainer - t\.borderWidth - t\.outlineWidthFocusRing \/ 2\) else listItemShape/);
});
