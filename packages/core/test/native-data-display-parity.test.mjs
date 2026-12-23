import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };
const VERSION = '0.0.0-test';

const readSpec = (name) => JSON.parse(readFileSync(new URL(`../../../components/${name}.spec.json`, import.meta.url), 'utf8'));
const readRuntime = (platform, name) => readFileSync(new URL(`../src/native/runtime/${platform}/${name}`, import.meta.url), 'utf8');

function emit(name) {
  const ir = resolveSpec(readSpec(name), options);
  return {
    swift: emitSwift(ir, { version: VERSION }).content,
    kotlin: emitKotlin(ir, { version: VERSION }).content,
  };
}

test('Avatar, GroupAvatar, AvatarStack and Token propagate avatar size/font/hideText overrides and clear TalkBack fallback leaks', () => {
  const avatar = emit('avatar');
  const stack = emit('avatar-stack');
  const group = emit('group-avatar');
  const token = emit('token');
  const iosModifiers = readRuntime('ios', 'WerewolfModifiers.swift');
  const androidModifiers = readRuntime('android', 'WerewolfModifiers.kt');

  assert.match(avatar.swift, /@Environment\(\\\.werewolfAvatarOverride\) private var avatarOverride/);
  assert.match(avatar.swift, /avatarOverride\?\.hideText != true/);
  assert.match(avatar.kotlin, /val avatarOverride = LocalWerewolfAvatarOverride\.current/);
  assert.match(avatar.kotlin, /avatarOverride\?\.hideText != true/);
  assert.match(avatar.kotlin, /\.clearAndSetSemantics \{\n\s+if \(alt\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = alt/);
  assert.match(avatar.kotlin, /iconColor \?: LocalWerewolfContentColor\.current/);

  assert.match(group.swift, /WerewolfCluster\([^\n]*showText: size != \.sm/);
  assert.match(group.kotlin, /showText = size != WerewolfGroupAvatarSize\.Sm,/);
  assert.match(iosModifiers, /WerewolfAvatarOverride\(size: tileSize, fontSize: theme\.fontSizeXs, hideText: !showText\)/);
  assert.match(androidModifiers, /WerewolfAvatarOverride\(size = tileSize, fontSize = theme\.fontSizeXs, hideText = !showText\)/);

  assert.match(stack.swift, /\.werewolfFocusRing\(isFocused, in: Capsule\(\)\)/);
  assert.match(stack.swift, /\.clipShape\(moreShape\)/);
  assert.match(stack.kotlin, /\.clickable\([^\n]*role = Role\.Button, onClick = onClick\)\n\s+\.werewolfHitArea\(\)\n\s+\.werewolfFocusRing\(focusVisible, CircleShape\)\n\s+\.werewolfPressScale\(pressed\)/);
  assert.match(stack.kotlin, /\.clip\(moreShape\)/);

  assert.match(token.swift, /\.werewolfTokenAvatar\(\)/);
  assert.match(token.kotlin, /WerewolfTokenAvatarSlot \{/);
});

test('Badge dot-only, Kbd and Image match web shadow, blur, spacing and accessibility semantics', () => {
  const badge = emit('badge');
  const kbd = emit('kbd');
  const image = emit('image');

  assert.match(badge.swift, /\.applyingShadows\(dotBoxShadow\)/);
  assert.match(badge.swift, /\.accessibilityHidden\(accessibilityLabel\.isEmpty\)/);
  assert.match(badge.swift, /\.accessibilityAddTraits\(\.isImage\)/);
  assert.match(badge.kotlin, /\.werewolfShadow\(dotBoxShadow, dotShape\)/);
  assert.match(badge.kotlin, /if \(accessibilityLabel\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = accessibilityLabel/);

  assert.match(kbd.swift, /HStack\(alignment: \.center, spacing: 0\)/);

  assert.match(image.swift, /\.applying\(blurredFilterBlur\) \{ \$0\.blur\(radius: \$1\) \}/);
  assert.match(image.kotlin, /\.blur\(blurredFilterBlur\)/);
  assert.match(image.kotlin, /\.clearAndSetSemantics \{\n\s+if \(alt\.isEmpty\(\)\) hideFromAccessibility\(\) else \{\n\s+role = Role\.Image\n\s+contentDescription = alt/);
});

test('DataTrend and Metadata render the web change chip, wrapping flow layout, mono tabular change and inherited box typography', () => {
  const trend = emit('data-trend');
  const metadata = emit('metadata');

  assert.match(trend.swift, /WerewolfFlowLayout\(spacing: t\.spacingSm, verticalSpacing: t\.spacingXs\)/);
  assert.match(trend.swift, /\.monospacedDigit\(\)/);
  assert.match(trend.swift, /t\.colorBackgroundSuccess/);
  assert.match(trend.swift, /t\.colorBackgroundDanger/);
  assert.match(trend.swift, /t\.fontWeightLight/);
  assert.match(trend.swift, /\.werewolfFont\(\.sans, weight: \.regular\)/);

  assert.match(trend.kotlin, /@OptIn\(ExperimentalLayoutApi::class\)/);
  assert.match(trend.kotlin, /FlowRow\(/);
  assert.match(trend.kotlin, /LocalWerewolfTextStyle\.current\.copy\(/);
  assert.match(trend.kotlin, /fontFeatureSettings = "tnum"/);
  assert.match(trend.kotlin, /t\.colorBackgroundSuccess/);
  assert.match(trend.kotlin, /t\.colorBackgroundDanger/);

  assert.match(metadata.swift, /\.fixedSize\(horizontal: false, vertical: true\)/);
  assert.match(metadata.kotlin, /LocalWerewolfTextStyle provides LocalWerewolfTextStyle\.current\.copy\(fontFamily =/);
});

test('CodeBlock fixes header truncation, floating clearance, clipping and Android copy hit-area order', () => {
  const code = emit('code-block');

  assert.match(code.swift, /Text\(language\)[\s\S]*?\.layoutPriority\(1\)/);
  assert.doesNotMatch(code.swift, /\.werewolfCompactVerticalHitArea\(/);
  assert.match(code.swift, /\.werewolfHitArea\(\)/);
  assert.match(code.swift, /size == \.lg \? t\.spacingSm : t\.spacingXs/);
  assert.match(code.swift, /t\.sizeIconMd \+ t\.spacingLg \+ t\.spacingLg/);
  assert.match(code.swift, /\.clipShape\(rootShape\)/);

  assert.match(code.kotlin, /Row\(\n\s+modifier = Modifier\.weight\(1f\),/);
  assert.match(code.kotlin, /\.clickable\(role = Role\.Button, onClick = onCopy\)\n\s+\.werewolfHitArea\(\),/);
  assert.match(code.kotlin, /size == WerewolfCodeBlockSize\.Lg \? |if \(size == WerewolfCodeBlockSize\.Lg\) t\.spacingSm else t\.spacingXs/);
  assert.match(code.kotlin, /\.clip\(rootShape\)/);
});

test('List, SortableList, Timeline, Checklist, Carousel, Table and Chart enforce parity across runtimes and emitters', () => {
  const list = emit('list');
  const timeline = emit('timeline');
  const checklist = emit('checklist');
  const carousel = emit('carousel');
  const table = emit('table');
  const chart = emit('chart');

  const iosListRuntime = readRuntime('ios', 'WerewolfListRuntime.swift');
  const androidListRuntime = readRuntime('android', 'WerewolfListRuntime.kt');
  const iosSortableRuntime = readRuntime('ios', 'WerewolfSortableListRuntime.swift');
  const androidSortableRuntime = readRuntime('android', 'WerewolfSortableListRuntime.kt');
  const iosPageRuntime = readRuntime('ios', 'WerewolfPageRuntime.swift');
  const androidPageRuntime = readRuntime('android', 'WerewolfPageRuntime.kt');
  const iosTableRuntime = readRuntime('ios', 'WerewolfTableRuntime.swift');
  const androidTableRuntime = readRuntime('android', 'WerewolfTableRuntime.kt');
  const iosPlot = readRuntime('ios', 'WerewolfPlot.swift');
  const androidPlot = readRuntime('android', 'WerewolfPlot.kt');

  assert.match(list.swift, /isInteractive && isEnabled/);
  assert.doesNotMatch(list.swift, /\.werewolfCompactCheckbox\(\)/);
  assert.match(list.kotlin, /enabled = enabled,/);
  assert.match(list.kotlin, /if \(selected\) this\.selected = true/);
  assert.match(iosListRuntime, /@Environment\(\\\.isEnabled\) private var isEnabled/);
  assert.match(androidListRuntime, /enabled: Boolean = true/);

  assert.match(iosSortableRuntime, /werewolfOuterShadows\(/);
  assert.match(iosSortableRuntime, /WerewolfSortableAccessibilityActions/);
  assert.match(androidSortableRuntime, /\.werewolfShadow\(if \(isDragging\) t\.shadowMed else t\.shadowPanel, shape\)/);
  assert.match(androidSortableRuntime, /CollectionInfo\(/);

  assert.match(timeline.swift, /Spacer\(minLength: 0\)/);
  assert.match(timeline.swift, /\.monospacedDigit\(\)/);
  assert.match(timeline.swift, /\.werewolfIconMdFrame\(\)/);
  assert.match(timeline.kotlin, /\.weight\(1f\)/);
  assert.match(timeline.kotlin, /\.werewolfIconMdSize\(\)/);

  assert.match(checklist.swift, /last: Bool = false/);
  assert.match(checklist.swift, /werewolfIcons\.circleCheckFilled/);
  assert.match(checklist.swift, /WerewolfTightVStack/);
  assert.match(checklist.kotlin, /last: Boolean = false/);
  assert.match(checklist.kotlin, /LocalWerewolfIcons\.current\.circleCheckFilled/);
  assert.match(checklist.kotlin, /WerewolfTightColumn/);

  assert.match(carousel.swift, /\.frame\(width: t\.spacingSm, height: t\.spacingSm\)/);
  assert.doesNotMatch(carousel.swift, /\.werewolfInsetShadow\(/);
  assert.match(carousel.kotlin, /\.size\(t\.spacingSm\)/);
  assert.match(carousel.kotlin, /Role\.Button/);
  assert.doesNotMatch(carousel.kotlin, /\.werewolfInsetShadow\(/);
  assert.match(iosPageRuntime, /handledRequestToken/);
  assert.match(androidPageRuntime, /handledRequestToken/);

  assert.match(table.swift, /WerewolfFlowLayout\(/);
  assert.match(table.swift, /\.werewolfBarArrival\(showsBar\)/);
  assert.match(table.kotlin, /FlowRow\(/);
  assert.match(iosTableRuntime, /motion\.exitAnimation\(/);
  assert.match(androidTableRuntime, /rememberWerewolfExitSpec/);

  assert.match(chart.swift, /grid: Bool\? = nil/);
  assert.match(chart.swift, /private var resolvedGrid: Bool \{ grid \?\? axes \}/);
  assert.match(chart.swift, /s\.invalidColor/);
  assert.match(chart.kotlin, /grid: Boolean\? = null/);
  assert.match(chart.kotlin, /val resolvedGrid = grid \?: axes/);
  assert.match(chart.kotlin, /style\.invalidColor/);
  assert.match(iosPlot, /WerewolfChartPalette\.strong\(/);
  assert.match(androidPlot, /WerewolfChartPalette\.strong\(/);
});
