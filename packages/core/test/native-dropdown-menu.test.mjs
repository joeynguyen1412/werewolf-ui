import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveSpec } from '../src/native/resolve.mjs';
import { checkNativeSpec } from '../src/native/check.mjs';
import { emitSwift } from '../src/native/swift/emit.mjs';
import { emitKotlin } from '../src/native/kotlin/emit.mjs';
import { checkOutputRules } from './helpers/native-source.mjs';

const manifest = JSON.parse(readFileSync(new URL('../data/manifest.json', import.meta.url), 'utf8'));
const spec = JSON.parse(readFileSync(new URL('../../../components/dropdown-menu.spec.json', import.meta.url), 'utf8'));
const iosRuntime = readFileSync(new URL('../src/native/runtime/ios/WerewolfLayers.swift', import.meta.url), 'utf8');
const androidRuntime = readFileSync(new URL('../src/native/runtime/android/WerewolfLayers.kt', import.meta.url), 'utf8');
const VERSION = '0.0.0-test';
const options = { bindingProperties: manifest.bindingProperties, tokens: manifest.tokens };

function emitted() {
  const ir = resolveSpec(spec, options);
  return { ir, swift: emitSwift(ir, { version: VERSION }).content, kotlin: emitKotlin(ir, { version: VERSION }) };
}

test('the DropdownMenu spec passes the native completeness checks, is stable and lists what is deferred', () => {
  checkNativeSpec(spec, options);
  assert.deepEqual(spec.native.status, { ios: 'stable', android: 'stable' });
  assert.equal(spec.behavior.present.layer, 'menu');
  assert.equal(spec.behavior.present.prop, 'open');
  assert.equal(spec.behavior.present.event, 'onOpenChange');
  assert.deepEqual([...spec.native.deferred.components].sort(), [
    'DropdownMenuCheckboxItem',
    'DropdownMenuRadioGroup',
    'DropdownMenuRadioItem',
    'DropdownMenuSub',
    'DropdownMenuSubContent',
    'DropdownMenuSubTrigger',
  ]);
  assert.deepEqual([...spec.native.deferred.parts].sort(), ['indicator', 'shortcut', 'subContent', 'subIcon', 'subTrigger']);
  assert.deepEqual([...spec.native.deferred.states].sort(), ['highlighted', 'open']);
  assert.deepEqual(spec.native.deferred.effects, ['ios:system-menu']);
});

test('swift: WerewolfDropdownMenu delegates to WerewolfMenuTrigger with optional isPresented, side, and align', () => {
  const { swift } = emitted();
  assert.match(swift, /public struct WerewolfDropdownMenu<TriggerContent: View>: View \{/);
  assert.match(swift, /sections: \[WerewolfMenuSection\],/);
  assert.match(swift, /isPresented: Binding<Bool>\? = nil,/);
  assert.match(swift, /side: WerewolfOverlaySide = \.bottom,/);
  assert.match(swift, /align: WerewolfOverlayAlign = \.start,/);
  assert.match(swift, /@ViewBuilder trigger: \(\) -> TriggerContent/);
  assert.match(swift, /WerewolfMenuTrigger\(/);
  assert.doesNotMatch(swift, /enum WerewolfDropdownMenuSide|enum WerewolfDropdownMenuAlign/);
});

test('compose: WerewolfDropdownMenu delegates to WerewolfMenuTrigger with optional open and onOpenChange', () => {
  const { kotlin } = emitted();
  assert.deepEqual(kotlin.warnings, []);
  const code = kotlin.content;
  assert.match(code, /fun WerewolfDropdownMenu\(/);
  assert.match(code, /sections: List<WerewolfMenuSection>,/);
  assert.match(code, /modifier: Modifier = Modifier,/);
  assert.match(code, /open: Boolean\? = null,/);
  assert.match(code, /onOpenChange: \(\(Boolean\) -> Unit\)\? = null,/);
  assert.match(code, /side: WerewolfOverlaySide = WerewolfOverlaySide\.Bottom,/);
  assert.match(code, /align: WerewolfOverlayAlign = WerewolfOverlayAlign\.Start,/);
  assert.match(code, /trigger: @Composable \(\) -> Unit,/);
  assert.match(code, /WerewolfMenuTrigger\(/);
  assert.doesNotMatch(code, /enum class WerewolfDropdownMenuSide|enum class WerewolfDropdownMenuAlign|androidx\.compose\.material/);
});

test('the runtime orders menu below sheet/dialog/toast/tooltip and provides structured menu types', () => {
  assert.match(iosRuntime, /public static let menu = 0\n\s+public static let sheet = 1\n\s+public static let dialog = 2\n\s+public static let toast = 3\n\s+public static let tooltip = 4/);
  assert.match(androidRuntime, /const val Menu = 0\n\s+const val Sheet = 1\n\s+const val Dialog = 2\n\s+const val Toast = 3\n\s+const val Tooltip = 4/);

  assert.match(iosRuntime, /public struct WerewolfMenuItem: Identifiable/);
  assert.match(iosRuntime, /public struct WerewolfMenuSection: Identifiable/);
  assert.match(iosRuntime, /Menu \{/);
  assert.match(iosRuntime, /Button\(role: item\.destructive \? \.destructive : nil, action: item\.action\)/);
  assert.match(iosRuntime, /\.disabled\(item\.disabled\)/);

  assert.match(androidRuntime, /class WerewolfMenuItem\(/);
  assert.match(androidRuntime, /class WerewolfMenuSection\(/);
  assert.match(androidRuntime, /BackHandler\(enabled = !entry\.closing\) \{ spec\.onDismissRequest\(\) \}/);
  assert.match(androidRuntime, /WerewolfPopoverSurface\(/);
  assert.match(androidRuntime, /\.verticalScroll\(rememberScrollState\(\)\)/);
  for (const token of [
    'colorBackgroundRaised',
    'colorBorder',
    'borderWidth',
    'radiusContainer',
    'shadowMed',
    'sizePanelPopover',
    'spacingXs',
    'spacingSm',
    'sizeElementSm',
    'sizeElementMd',
    'radiusItem',
    'fontSizeXs',
    'fontSizeSm',
    'colorTextSecondary',
    'colorTextPrimary',
    'colorTextDanger',
    'colorTextDisabled',
    'colorIconPrimary',
    'colorIconDisabled',
    'colorOverlayHover',
  ]) {
    assert.match(androidRuntime, new RegExp(`theme\\.${token}\\b`), `android ${token}`);
  }
});

test('the native examples pass sections and a trigger', () => {
  for (const example of spec.native.examples) {
    assert.match(example.swift, /WerewolfDropdownMenu\(sections:/);
    assert.match(example.kotlin, /WerewolfDropdownMenu\(/);
  }
});

test('both outputs follow the generated output rules', () => {
  const { ir, swift, kotlin } = emitted();
  assert.deepEqual(checkOutputRules(swift, ir, 'swift'), []);
  assert.deepEqual(checkOutputRules(kotlin.content, ir, 'kotlin'), []);
});
