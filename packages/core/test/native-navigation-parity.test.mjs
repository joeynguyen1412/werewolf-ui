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

test('BottomNav spans phones with spacing-md margins and caps at size-panel-lg on web and native', () => {
  const iosModifiers = readRuntime('ios', 'WerewolfModifiers.swift');
  const androidModifiers = readRuntime('android', 'WerewolfModifiers.kt');
  const webBottomNav = readFileSync(new URL('../../../registry/werewolf/ui/bottom-nav.tsx', import.meta.url), 'utf8');

  assert.match(webBottomNav, /calc\(var\(--spacing-md\)\+var\(--spacing-safe-left\)\)/);
  assert.match(webBottomNav, /calc\(var\(--spacing-md\)\+var\(--spacing-safe-right\)\)/);
  assert.match(webBottomNav, /max-w-panel-lg/);
  assert.match(iosModifiers, /struct WerewolfBarWidthModifier[\s\S]*?\.frame\(maxWidth: theme\.sizePanelLg\)\n\s+\.padding\(\.horizontal, theme\.spacingMd\)\n\s+\.frame\(maxWidth: \.infinity\)/);
  assert.match(androidModifiers, /fun Modifier\.werewolfBarInsets\(\): Modifier[\s\S]*?\.padding\(horizontal = theme\.spacingMd\)/);
  assert.match(androidModifiers, /fun Modifier\.werewolfBarWidth\(\): Modifier[\s\S]*?widthIn\(max = theme\.sizePanelLg\)\.fillMaxWidth\(\)/);
});

test('BottomNav snaps its first Android indicator placement, centers icons and sizes count badges to 16pt/dp circles', () => {
  const bottomNav = emit('bottom-nav');

  assert.match(bottomNav.swift, /\.frame\(minWidth: badgeMinWidth \?\? 0, minHeight: badgeMinHeight \?\? 0\)\n\s+\.background\(badgeShape\.fill\(/);
  assert.match(bottomNav.swift, /return t\.sizeInlineXs/);
  assert.match(bottomNav.kotlin, /var placed by remember \{ mutableStateOf\(false\) \}/);
  assert.match(bottomNav.kotlin, /val indicatorX = if \(placed\) animatedX else targetX/);
  assert.match(bottomNav.kotlin, /val indicatorWidth = if \(placed\) animatedWidth else targetWidth/);
  assert.match(bottomNav.kotlin, /SideEffect \{ if \(indicatorBounds != null\) placed = true \}/);
  assert.match(bottomNav.kotlin, /Box\(modifier = Modifier\.werewolfIconFrame\(\)\.clearAndSetSemantics \{\}, contentAlignment = Alignment\.Center\)/);
  assert.match(bottomNav.kotlin, /\.widthIn\(min = badgeMinWidth\)\n\s+\.heightIn\(min = badgeMinHeight\)/);
  assert.match(bottomNav.kotlin, /val badgeMinWidth = t\.sizeInlineXs/);
});

test('Tabs seats the underline mark flush on the baseline and applies trigger typography on Android', () => {
  const tabs = emit('tabs');

  assert.match(tabs.swift, /var markOffsetY: CGFloat/);
  assert.match(tabs.swift, /\.transformEnvironment\(\\\.werewolfTabs\) \{ \$0\.markOffsetY = listPaddingBottom \?\? 0 \}/);
  assert.match(tabs.swift, /\.offset\(y: markHeight == nil \? 0 : markOffsetY\)/);
  assert.match(tabs.swift, /\.werewolfHitArea\(horizontal: true, vertical: false\)/);

  assert.match(tabs.kotlin, /val markOffsetY: Dp = 0\.dp,/);
  assert.match(tabs.kotlin, /if \(listBorderBottomWidth != null\) \(listPaddingBottom \?: 0\.dp\) else 0\.dp/);
  assert.match(tabs.kotlin, /\.then\(if \(markHeight != null\) Modifier\.offset\(y = group\.markOffsetY\) else Modifier\)/);
  assert.match(tabs.kotlin, /LocalWerewolfTextStyle provides LocalWerewolfTextStyle\.current\.copy\(fontFamily = LocalWerewolfFonts\.current\.resolve/);
  assert.match(tabs.kotlin, /fontSize = triggerFontSize, fontWeight = werewolfFontWeight\(triggerFontWeight\)/);
  assert.match(tabs.kotlin, /if \(edge > 0f\) drawRect\(/);
  assert.match(tabs.kotlin, /\.then\(if \(listBorderWidth != null\) Modifier\.border\(listBorderWidth, listBorderColor, listShape\) else Modifier\)/);
});

test('Stepper left-aligns vertical steps, omits bottom padding on the last step and centers icon slots on Android', () => {
  const stepper = emit('stepper');

  assert.match(stepper.swift, /if orientation == \.vertical \{\n\s+VStack\(alignment: \.leading, spacing: 0\)/);
  assert.match(stepper.swift, /\.applying\(last \? nil : railPaddingBottom\) \{ \$0\.padding\(\.bottom, \$1\) \}/);
  assert.match(stepper.swift, /\.applying\(last \? nil : bodyPaddingBottom\) \{ \$0\.padding\(\.bottom, \$1\) \}/);

  assert.match(stepper.kotlin, /if \(orientation == WerewolfStepperOrientation\.Vertical\) \{\n\s+Column\(\n\s+modifier = Modifier\n\s+\.fillMaxWidth\(\),\n\s+verticalArrangement = Arrangement\.Top,\n\s+horizontalAlignment = Alignment\.Start,/);
  assert.match(stepper.kotlin, /horizontalArrangement = Arrangement\.spacedBy\(verticalStepGap, Alignment\.Start\),/);
  assert.match(stepper.kotlin, /\.padding\(bottom = if \(last\) 0\.dp else railPaddingBottom\)/);
  assert.match(stepper.kotlin, /\.padding\(bottom = if \(last\) 0\.dp else bodyPaddingBottom\)/);
  assert.match(stepper.kotlin, /contentAlignment = Alignment\.Center,/);
});

test('Breadcrumb uses the ellipsis icon on both platforms, aligns the Android trigger and keeps plain ancestors secondary', () => {
  const ios = readRuntime('ios', 'WerewolfBreadcrumbRuntime.swift');
  const android = readRuntime('android', 'WerewolfBreadcrumbRuntime.kt');

  assert.match(ios, /werewolfIcons\.ellipsis\n\s+\.resizable\(\)\n\s+\.scaledToFit\(\)/);
  assert.doesNotMatch(ios, /Image\(systemName: "ellipsis"\)/);
  assert.match(ios, /\.foregroundStyle\(isCurrent \? t\.colorTextPrimary : t\.colorTextSecondary\)/);

  assert.match(android, /modifier = Modifier\.align\(Alignment\.CenterVertically\),/);
  assert.match(android, /imageVector = icons\.ellipsis,/);
  assert.doesNotMatch(android, /text = "\.\.\."/);
  assert.match(android, /color = if \(segment\.isCurrent\) t\.colorTextPrimary else t\.colorTextSecondary,/);
});

test('Pagination filters inset rim layers out of the iOS outer shadow, paints the seat gradient and uses themed corner shapes', () => {
  const ios = readRuntime('ios', 'WerewolfPaginationRuntime.swift');
  const android = readRuntime('android', 'WerewolfPaginationRuntime.kt');

  assert.doesNotMatch(ios, /werewolfPaginationShadow/);
  assert.match(ios, /let shape = WerewolfRoundedRectangle\(cornerRadius: t\.radiusElement, theme: t\)/);
  assert.match(ios, /\.werewolfSeatBackground\(shape, color: isCurrent \? t\.colorBackgroundSeatTop : \.clear, seated: isCurrent, theme: t\)/);
  assert.match(ios, /\.werewolfOuterShadows\(isCurrent \? t\.shadowSeat : nil\)/);

  assert.match(android, /val shape = werewolfCornerShape\(t\.radiusElement\)/);
  assert.doesNotMatch(android, /RoundedCornerShape/);
  assert.match(android, /\.werewolfSeatBackground\(t\.colorBackgroundSeatTop, seated = true, tokens = t, shape = shape\)/);
  assert.match(android, /is PaginationSegment\.Ellipsis -> \{\n\s+Box\(\n\s+modifier = Modifier\n\s+\.align\(Alignment\.CenterVertically\)/);
});
