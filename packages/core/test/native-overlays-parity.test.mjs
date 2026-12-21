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

test('iOS tooltip resolves anchor bounds synchronously via anchorPreference and custom Layout', () => {
  const layers = readRuntime('ios', 'WerewolfLayers.swift');
  assert.match(layers, /private struct WerewolfTooltipAnchorKey: PreferenceKey/);
  assert.match(layers, /private struct WerewolfTooltipLayout: Layout/);
  assert.match(layers, /\.overlayPreferenceValue\(WerewolfTooltipAnchorKey\.self\)/);
  assert.match(layers, /\.anchorPreference\(key: WerewolfTooltipAnchorKey\.self, value: \.bounds\)/);
  assert.doesNotMatch(layers, /WerewolfHostSizeKey|WerewolfAnchorKey|WerewolfSafeInsetsKey/);
});

test('dialogs scroll inside spacing-lg viewport padding on iOS and Android without duplicating iOS content or crashing Android LazyColumn', () => {
  const iosLayers = readRuntime('ios', 'WerewolfLayers.swift');
  const androidLayers = readRuntime('android', 'WerewolfLayers.kt');
  const dialog = emit('dialog');
  const alertDialog = emit('alert-dialog');
  assert.doesNotMatch(iosLayers, /ViewThatFits/);
  assert.match(iosLayers, /private struct WerewolfDialogScrollBehavior: ViewModifier/);
  assert.match(iosLayers, /ScrollView\(\.vertical\) \{\s+live\.view/);
  assert.match(iosLayers, /\.frame\(maxWidth: theme\.sizePanelLg\)\n\s+\.padding\(theme\.spacingLg\)\n\s+\.frame\(width: proxy\.size\.width\)\n\s+\.frame\(minHeight: proxy\.size\.height, alignment: \.center\)/);
  assert.match(androidLayers, /WerewolfLayer\.Dialog -> Box\(\s+Modifier\s+\.fillMaxSize\(\)\s+\.imePadding\(\)\s+\.padding\(theme\.spacingLg\)/);
  assert.doesNotMatch(androidLayers, /\.widthIn\(max = theme\.sizePanelLg\)\n\s+\.verticalScroll\(/);
  assert.doesNotMatch(dialog.kotlin, /\.verticalScroll\(/);
  assert.match(dialog.kotlin, /Box\(modifier = Modifier\.fillMaxWidth\(\)\.weight\(1f, fill = false\)\) \{\n\s+content\?\.invoke\(\)/);
  assert.match(alertDialog.kotlin, /\.padding\(contentPadding\)\n\s+\.verticalScroll\(rememberScrollState\(\)\)/);
});

test('iOS popover stays anchored on compact widths and uses the raised background token', () => {
  const iosLayers = readRuntime('ios', 'WerewolfLayers.swift');
  assert.match(iosLayers, /#available\(iOS 16\.4, \*\) \{\s+surface\(\)\s+\.frame\(idealWidth: theme\.sizePanelPopover\)\s+\.presentationCompactAdaptation\(\.popover\)\s+\.presentationBackground\(theme\.colorBackgroundRaised\)/);
});

test('Dialog and AlertDialog left-align stretched vertical content and avoid duplicate fillMaxWidth', () => {
  const dialog = emit('dialog');
  const alertDialog = emit('alert-dialog');
  const popover = emit('popover');
  const dialogSpec = readSpec('dialog');

  assert.match(dialog.swift, /VStack\(alignment: \.leading, spacing: contentGap \?\? 0\)/);
  assert.match(dialog.swift, /content\n\s+\.frame\(maxWidth: \.infinity, alignment: \.leading\)/);
  assert.match(dialog.kotlin, /horizontalAlignment = Alignment\.Start,/);
  assert.match(dialog.kotlin, /Box\(modifier = Modifier\.fillMaxWidth\(\)\.weight\(1f, fill = false\)\) \{\n\s+content\?\.invoke\(\)/);
  assert.match(alertDialog.swift, /VStack\(alignment: \.leading, spacing: contentGap \?\? 0\)/);
  assert.match(alertDialog.swift, /VStack\(alignment: \.leading, spacing: footerGap \?\? 0\)/);
  assert.match(alertDialog.kotlin, /horizontalAlignment = Alignment\.Start,/);
  assert.doesNotMatch(dialog.kotlin, /\.fillMaxWidth\(\)\s+\.fillMaxWidth\(\)/);
  assert.doesNotMatch(alertDialog.kotlin, /\.fillMaxWidth\(\)\s+\.fillMaxWidth\(\)/);
  assert.doesNotMatch(popover.kotlin, /\.fillMaxWidth\(\)\s+\.fillMaxWidth\(\)/);
  assert.match(dialogSpec.native.examples[0].swift, /fullWidth: true/);
  assert.match(dialogSpec.native.examples[0].kotlin, /fullWidth = true/);
});

test('Android root text style uses the root part name so Popover applies font-size-sm and font-family', () => {
  const popover = emit('popover');
  assert.match(popover.kotlin, /val rootTextStyle = LocalWerewolfTextStyle\.current\.copy\(/);
  assert.match(popover.kotlin, /fontFamily = LocalWerewolfFonts\.current\.resolve\(/);
  assert.match(popover.kotlin, /fontSize = contentFontSize,/);
  assert.match(popover.kotlin, /LocalWerewolfTextStyle provides rootTextStyle,/);
});

test('Android popover and menu respect safe area, flip toward more room, size menus naturally, scroll popovers and draw full-width separators', () => {
  const androidLayers = readRuntime('android', 'WerewolfLayers.kt');
  const popover = emit('popover');
  assert.match(androidLayers, /if \(bottomSpace < surface\.height && topSpace > bottomSpace\) WerewolfOverlaySide\.Top else WerewolfOverlaySide\.Bottom/);
  assert.match(androidLayers, /safeLeftPx: Int = 0,/);
  assert.match(androidLayers, /if \(spec\.layer == WerewolfLayer\.Menu\) Modifier\.widthIn\(max = panelWidth\) else Modifier\.width\(panelWidth\)/);
  assert.match(androidLayers, /\.widthIn\(min = WerewolfMenuMetrics\.MinWidth, max = theme\.sizePanelPopover\)\n\s+\.width\(IntrinsicSize\.Max\)/);
  assert.match(androidLayers, /\.heightIn\(max = maxPanelHeight\)/);
  assert.match(androidLayers, /\.verticalScroll\(rememberScrollState\(\)\)\n\s+\.padding\(vertical = theme\.spacingXs\)/);
  assert.match(popover.kotlin, /\.padding\(top = contentPaddingBlock, bottom = contentPaddingBlock\)\n\s+\.verticalScroll\(rememberScrollState\(\)\)/);
});

test('Android ContextMenu resets open when disabled changes to true', () => {
  const contextMenu = readRuntime('android', 'WerewolfContextMenuRuntime.kt');
  assert.match(contextMenu, /LaunchedEffect\(disabled\) \{\s+if \(disabled && open\) \{\s+open = false\s+onOpenChange\?\.invoke\(false\)/);
});

test('Sheet clips its Android top border to rounded corners and fills full-height sheets', () => {
  const sheet = emit('sheet');
  const androidLayers = readRuntime('android', 'WerewolfLayers.kt');
  const androidModifiers = readRuntime('android', 'WerewolfModifiers.kt');

  assert.doesNotMatch(sheet.swift, /\.werewolfHitArea\(\)/);
  assert.doesNotMatch(sheet.kotlin, /\.werewolfHitArea\(\)/);
  assert.match(sheet.kotlin, /\.werewolfTopBorder\(contentBorderTopWidth, contentBorderColor, contentShape, contentBorderTopRadius\)/);
  assert.match(androidModifiers, /fun Modifier\.werewolfTopBorder\(/);
  assert.match(androidModifiers, /clipPath\(clip\)/);
  assert.match(androidModifiers, /drawOutline\(outline, color = color, style = Stroke\(width = edge \* 2f\)\)/);
  assert.match(sheet.kotlin, /Arrangement\.spacedBy\(contentGap, Alignment\.Top\)/);
  assert.match(androidLayers, /if \(full\) Modifier\.height\(currentMaxDp\) else Modifier\.heightIn\(max = currentMaxDp\)/);
  assert.match(androidLayers, /if \(full\) Modifier\.fillMaxHeight\(\)\.background\(theme\.colorBackgroundRaised\) else Modifier/);
});

test('Android Tooltip uses window coordinates minus hostOrigin and lineHeightSm', () => {
  const androidLayers = readRuntime('android', 'WerewolfLayers.kt');
  assert.match(androidLayers, /anchor = coords\.boundsInWindow\(\)/);
  assert.match(androidLayers, /left = tip\.anchor\.left - hostOrigin\.x,/);
  assert.match(androidLayers, /lineHeight = theme\.lineHeightSm,/);
});

test('Toast aligns icon to top with description, flushes content on Android and supplies status icons in both toasters', () => {
  const toast = emit('toast');
  const iosIcons = readRuntime('ios', 'WerewolfIcons.swift');
  const androidIcons = readRuntime('android', 'WerewolfIcons.kt');
  const iosToaster = readRuntime('ios', 'WerewolfToaster.swift');
  const androidToaster = readRuntime('android', 'WerewolfToaster.kt');

  assert.match(toast.swift, /HStack\(alignment: description == nil \? \.center : \.top, spacing: rootGap \?\? 0\)/);
  assert.match(toast.swift, /HStack\(alignment: description == nil \? \.center : \.top, spacing: 0\)/);
  assert.match(toast.swift, /\.werewolfHitArea\(\)\n\s+\.padding\(\.vertical, -max\(0, t\.sizeTargetMin - \(closeIconHeight \?\? 0\)\) \/ 2\)\n\s+\.padding\(\.horizontal, -max\(0, t\.sizeTargetMin - \(closeIconWidth \?\? 0\)\) \/ 2\)/);
  assert.match(toast.kotlin, /verticalAlignment = if \(description != null\) Alignment\.Top else Alignment\.CenterVertically,/);
  assert.match(toast.kotlin, /Box\(Modifier\.weight\(1f\)\)/);
  assert.doesNotMatch(toast.kotlin, /Spacer\(Modifier\.weight\(1f\)\)/);

  for (const name of ['circleCheck', 'alertCircle', 'infoCircle']) {
    assert.match(iosIcons, new RegExp(`public var ${name}: Image`), `ios ${name}`);
    assert.match(androidIcons, new RegExp(`val ${name}: ImageVector`), `android ${name}`);
  }
  assert.match(iosToaster, /icons\.circleCheck/);
  assert.match(iosToaster, /icons\.alertCircle/);
  assert.match(iosToaster, /icons\.alertTriangle/);
  assert.match(iosToaster, /icons\.infoCircle/);
  assert.match(iosToaster, /\.werewolfInsetShadow\(theme\.shadowMed,/);
  assert.match(iosToaster, /\.accessibilityElement\(children: \.contain\)/);
  assert.match(iosToaster, /@GestureState private var isDragging = false/);
  assert.match(iosToaster, /\.frame\(minHeight: theme\.sizeElementSm\)/);
  assert.match(iosToaster, /\.werewolfHitArea\(\)\n\s+\.padding\(\.vertical, -max\(0, theme\.sizeTargetMin - theme\.sizeIconMd\) \/ 2\)\n\s+\.padding\(\.horizontal, -max\(0, theme\.sizeTargetMin - theme\.sizeIconMd\) \/ 2\)/);
  assert.match(iosToaster, /\.werewolfSeatBackground\(actionShape, color: theme\.colorBackgroundSeatTop, seated: true, theme: theme\)/);
  assert.match(iosToaster, /\.werewolfInsetShadow\(theme\.shadowSeat, in: actionShape, edge: theme\.borderWidth\)/);

  assert.match(androidToaster, /icons\.circleCheck/);
  assert.match(androidToaster, /icons\.alertCircle/);
  assert.match(androidToaster, /icons\.alertTriangle/);
  assert.match(androidToaster, /icons\.infoCircle/);
  assert.match(androidToaster, /\.werewolfShadow\(theme\.shadowMed, shape\)/);
  assert.match(androidToaster, /\.werewolfInsetShadow\(theme\.shadowMed, shape, theme\.borderWidth\)/);
  assert.match(androidToaster, /padding\(horizontal = theme\.spacingLg, vertical = theme\.spacingMd\)/);
  assert.match(androidToaster, /\.heightIn\(min = theme\.sizeElementSm\)/);
  assert.match(androidToaster, /\.werewolfSeatBackground\(theme\.colorBackgroundSeatTop, seated = true, tokens = theme, shape = actionShape\)/);
  assert.match(androidToaster, /\.werewolfInsetShadow\(theme\.shadowSeat, actionShape, theme\.borderWidth\)/);
});
