import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (relative) => {
  try {
    return fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  } catch {
    return '';
  }
};
const runtime = (platform, name) => read(`../src/native/runtime/${platform}/${name}`);
const swift = { layers: runtime('ios', 'WerewolfLayers.swift'), toaster: runtime('ios', 'WerewolfToaster.swift'), modifiers: runtime('ios', 'WerewolfModifiers.swift'), theme: runtime('ios', 'WerewolfTheme.swift') };
const kotlin = { layers: runtime('android', 'WerewolfLayers.kt'), toaster: runtime('android', 'WerewolfToaster.kt'), blur: runtime('android', 'WerewolfBackdropBlur.kt'), theme: runtime('android', 'WerewolfTheme.kt') };
const tailwind = read('../../tokens/src/tailwind.mjs');
const sheetTsx = read('../../../registry/werewolf/ui/sheet.tsx');
const dialogTsx = read('../../../registry/werewolf/ui/dialog.tsx');
const toastTsx = read('../../../registry/werewolf/ui/toast.tsx');
const sheetSpec = JSON.parse(read('../../../components/sheet.spec.json'));
const toastSpec = JSON.parse(read('../../../components/toast.spec.json'));
const manifest = JSON.parse(read('../data/manifest.json'));
const both = { swift: [swift.layers, swift.toaster], kotlin: [kotlin.layers, kotlin.toaster] };

test('the layer runtime files are listed in runtime() for both platforms', () => {
  const ios = manifest.native.ios.runtime.map((file) => file.path);
  const android = manifest.native.android.runtime.map((file) => file.path);
  for (const name of ['WerewolfLayers', 'WerewolfToaster']) {
    assert.ok(ios.includes(`ios/${name}.swift`), `ios ${name}`);
    assert.ok(android.includes(`android/${name}.kt`), `android ${name}`);
  }
});

test('SwiftUI layer runtime exposes the public API of the addendum', () => {
  const code = swift.layers;
  assert.match(code, /public struct WerewolfLayerHost<Content: View>: View/);
  assert.match(code, /func werewolfPresent<Surface: View>\(/);
  assert.match(code, /_ isPresented: Binding<Bool>,\s+layer: WerewolfLayer,\s+title: String,/);
  assert.match(code, /public enum WerewolfLayer\b/);
  assert.match(code, /case popover\n\s+case menu\n\s+case sheet\n\s+case dialog/);
  assert.match(code, /public enum WerewolfDetent: CaseIterable/);
  assert.match(code, /case sm, md, lg, full/);
  assert.match(code, /public enum WerewolfLayerMotion/);
  assert.match(code, /var werewolfBottomInset: CGFloat/);
  assert.match(code, /func werewolfBottomInset\(_ /);
  assert.match(code, /public struct WerewolfBottomInsetKey: PreferenceKey/);
  assert.match(swift.toaster, /public final class WerewolfToaster: ObservableObject/);
  assert.match(swift.toaster, /var werewolfToaster: WerewolfToaster/);
});

test('Compose layer runtime exposes the public API of the addendum', () => {
  const code = kotlin.layers;
  assert.match(code, /fun WerewolfLayerHost\(/);
  assert.match(code, /fun WerewolfPresent\(\s+open: Boolean,\s+layer: WerewolfLayer,\s+title: String,\s+onDismissRequest: \(\) -> Unit,/);
  assert.match(code, /enum class WerewolfLayer \{\s+Popover,\s+Menu,\s+Sheet,\s+Dialog,?\s+\}/);
  assert.match(code, /enum class WerewolfDetent\(val fraction: Float\)/);
  for (const name of ['Sm', 'Md', 'Lg', 'Full']) assert.match(code, new RegExp(`\\b${name}\\(`), name);
  assert.match(code, /object WerewolfLayerMotion/);
  assert.match(code, /val LocalWerewolfBottomInset = compositionLocalOf \{ 0\.dp \}/);
  assert.match(code, /val LocalWerewolfBottomInsetReporter = /);
  assert.match(kotlin.toaster, /class WerewolfToaster\b/);
  assert.match(kotlin.toaster, /val LocalWerewolfToaster = /);
});

test('the bottom inset defaults to zero on both platforms', () => {
  assert.match(swift.layers, /struct WerewolfBottomInsetEnvironmentKey: EnvironmentKey \{\s+static let defaultValue: CGFloat = 0\n/);
  assert.match(swift.layers, /struct WerewolfBottomInsetKey: PreferenceKey \{\s+public static let defaultValue: CGFloat = 0\n/);
  assert.match(kotlin.layers, /compositionLocalOf \{ 0\.dp \}/);
});

test('the layer order is popover/menu, sheet, dialog, toast, tooltip on both platforms', () => {
  assert.match(swift.layers, /public static let popover = 0\n\s+public static let menu = 0\n\s+public static let sheet = 1\n\s+public static let dialog = 2\n\s+public static let toast = 3\n\s+public static let tooltip = 4/);
  assert.match(kotlin.layers, /const val Popover = 0\n\s+const val Menu = 0\n\s+const val Sheet = 1\n\s+const val Dialog = 2\n\s+const val Toast = 3\n\s+const val Tooltip = 4/);
});

test('detent fractions equal the caps of the bottom Sheet on the web', () => {
  const web = {};
  for (const m of sheetTsx.matchAll(/side: \["top", "bottom"\], size: "(sm|md|lg)", className: "max-h-(\d)\/(\d)"/g)) web[m[1]] = [Number(m[2]), Number(m[3])];
  assert.deepEqual(web, { sm: [1, 3], md: [1, 2], lg: [3, 4] });
  assert.match(sheetTsx, /side: "bottom",\s+size: "full",\s+className:\s+"h-\[calc\(100dvh-var\(--spacing-safe-top\)-var\(--spacing-lg\)\)\]/);
  assert.match(swift.layers, /case \.sm: return 1\.0 \/ 3\.0/);
  assert.match(swift.layers, /case \.md: return 1\.0 \/ 2\.0/);
  assert.match(swift.layers, /case \.lg: return 3\.0 \/ 4\.0/);
  assert.match(swift.layers, /case \.full: return 1\.0\n/);
  assert.match(kotlin.layers, /Sm\(1f \/ 3f\)/);
  assert.match(kotlin.layers, /Md\(1f \/ 2f\)/);
  assert.match(kotlin.layers, /Lg\(3f \/ 4f\)/);
  assert.match(kotlin.layers, /Full\(1f\)/);
});

test('the Android swipe thresholds equal the numbers in the Sheet spec', () => {
  const text = sheetSpec.props.swipeToDismiss.description;
  assert.match(text, /25 percent of the travel distance or 80px/);
  assert.match(text, /at least 0\.5 px\/ms in the travel direction/);
  assert.match(kotlin.layers, /object WerewolfSheetDismiss/);
  assert.match(kotlin.layers, /const val HeightFraction = 0\.25f/);
  assert.match(kotlin.layers, /val Distance = 80\.dp/);
  assert.match(kotlin.layers, /val Velocity = 500\.dp/);
  assert.match(kotlin.layers, /spring<Float>\(dampingRatio = Spring\.DampingRatioNoBouncy/);
  assert.match(kotlin.layers, /alpha = if \(reduced\) progress else 1f/);
  assert.match(kotlin.layers, /PredictiveBackHandler/);
  assert.match(kotlin.layers, /theme\.sizePanelXl/);
  assert.match(kotlin.layers, /WindowInsets\.statusBars/);
});

test('enter durations equal the transition classes of dialog, sheet and toast', () => {
  assert.match(dialogTsx, /bg-overlay-scrim transition-\[opacity\] duration-slow ease-enter/);
  assert.match(dialogTsx, /transition-\[scale,opacity\] duration-slow ease-enter/);
  assert.match(dialogTsx, /motion-safe:starting:scale-95/);
  assert.match(sheetTsx, /transition-\[translate,opacity\] duration-slow ease-enter/);
  assert.match(toastTsx, /transition-\[opacity\] duration-medium ease-enter/);
  assert.match(swift.layers, /case \.scrim, \.sheet, \.dialog: return theme\.durationSlow\n\s+case \.toast: return theme\.durationMedium\n\s+case \.tooltip: return theme\.durationFast/);
  assert.match(kotlin.layers, /WerewolfLayerSurface\.Scrim, WerewolfLayerSurface\.Sheet, WerewolfLayerSurface\.Dialog -> theme\.durationSlowMs\n\s+WerewolfLayerSurface\.Popover, WerewolfLayerSurface\.Menu, WerewolfLayerSurface\.Toast -> theme\.durationMediumMs\n\s+WerewolfLayerSurface\.Tooltip -> theme\.durationFastMs/);
});

test('exit durations and the dialog scale equal what the web writes for animate-exit-*', () => {
  assert.match(tailwind, /name\.startsWith\('slide-'\) \|\| name === 'collapse' \? 'medium' : 'fast'/);
  assert.match(tailwind, /\['scale', 'opacity: 0;\\n    scale: 0\.95;'\]/);
  assert.match(swift.layers, /static let dialogScale: CGFloat = 0\.95/);
  assert.match(kotlin.layers, /const val DialogScale = 0\.95f/);
  assert.match(swift.layers, /case \.scrim, \.dialog, \.tooltip: return theme\.durationFast\n\s+case \.sheet, \.toast: return theme\.durationMedium/);
  assert.match(kotlin.layers, /WerewolfLayerSurface\.Scrim, WerewolfLayerSurface\.Dialog, WerewolfLayerSurface\.Popover, WerewolfLayerSurface\.Menu, WerewolfLayerSurface\.Tooltip -> theme\.durationFastMs\n\s+WerewolfLayerSurface\.Sheet, WerewolfLayerSurface\.Toast -> theme\.durationMediumMs/);
  assert.match(swift.layers, /shown \? theme\.easeEnter : theme\.easeExit/);
  assert.match(kotlin.layers, /if \(shown\) theme\.easeEnter else theme\.easeExit/);
});

test('every layer motion reads reduce motion and drops movement and scale but keeps the fade', () => {
  assert.match(swift.layers, /WerewolfMotion\(\)/);
  assert.match(swift.layers, /\.reduced/);
  assert.match(swift.layers, /static func hiddenScale\(_ surface: Surface, reduced: Bool\) -> CGFloat \{\s+if reduced \{ return 1 \}/);
  assert.match(swift.layers, /static func hiddenOffset\(_ surface: Surface, reduced: Bool, height: CGFloat\) -> CGFloat \{\s+if reduced \{ return 0 \}/);
  assert.match(swift.layers, /\.opacity\(shown \? 1 : 0\)/);
  assert.match(kotlin.layers, /rememberReduceMotion\(\)/);
  assert.match(kotlin.layers, /fun hiddenScale\(surface: WerewolfLayerSurface, reduced: Boolean\): Float \{\s+if \(reduced\) return 1f/);
  assert.match(kotlin.layers, /fun hiddenOffsetFraction\(surface: WerewolfLayerSurface, reduced: Boolean\): Float \{\s+if \(reduced\) return 0f/);
  assert.match(kotlin.layers, /alpha = progress/);
  assert.match(kotlin.toaster, /rememberReduceMotion\(\)/);
});

test('the iOS Sheet is the system sheet with content-hugging detents, system grabber, and the Werewolf surface behind #available', () => {
  const code = swift.layers;
  assert.match(code, /\.sheet\(\s+isPresented: isPresented,/);
  assert.match(code, /\.presentationDetents\(/);
  assert.match(code, /\.presentationDragIndicator\(showIndicator \? \.visible : \.hidden\)/);
  assert.match(code, /\.interactiveDismissDisabled\(!swipeToDismiss\)/);
  assert.match(code, /return \[\.height\(resting\), \.large\]/);
  assert.match(code, /return \[\.height\(resting\)\]/);
  const after = code.slice(code.indexOf('#available(iOS 16.4, *)'));
  assert.ok(code.includes('#available(iOS 16.4, *)'), 'availability check');
  assert.match(after, /\.presentationBackground\(/);
  assert.match(after, /\.presentationCornerRadius\(detent == \.full \? nil : cornerRadius\)/);
  assert.match(after, /\.presentationContentInteraction\(\.resizes\)/);
  const before = code.slice(0, code.indexOf('#available(iOS 16.4, *)'));
  assert.doesNotMatch(before, /presentationBackground|presentationCornerRadius|presentationContentInteraction/);
  assert.match(after, /\} else \{[^}]*base\s+\.background\(background\.ignoresSafeArea\(\)\)/, 'iOS 16.0 to 16.3 still get the themed sheet color');
  assert.match(code, /WerewolfLayerHost \{/, 'a nested host inside every system sheet');
});

test('the iOS dialog and toast are drawn by the host: scrim token, modal traits, escape action, content behind hidden', () => {
  const code = swift.layers;
  assert.match(code, /theme\.colorOverlayScrim/);
  assert.match(code, /\.accessibilityAddTraits\(\.isModal\)/);
  assert.match(code, /\.accessibilityAction\(\.escape\)/);
  assert.match(code, /\.accessibilityHidden\(center\.hasModal\)/);
  assert.match(code, /\.accessibilityLabel\(live\.title\)/);
  assert.doesNotMatch(code, /\.alert\(|\.confirmationDialog\(|\.fullScreenCover\(/);
});

test('Android layer runtime: back closes the topmost layer, the scrim is drawn by the host, a drag follows the finger', () => {
  const code = kotlin.layers;
  assert.match(code, /^import androidx\.activity\.compose\.BackHandler$/m);
  assert.match(code, /BackHandler\(enabled = /);
  assert.match(code, /theme\.colorOverlayScrim/);
  assert.match(code, /detectVerticalDragGestures|draggable\(/);
  assert.match(code, /paneTitle = spec\.title/);
  assert.match(code, /dismiss \{/);
  assert.match(code, /WindowInsets\.ime/);
  assert.match(code, /WindowInsets\.navigationBars\.union\(WindowInsets\.ime\)/);
  assert.doesNotMatch(code, /androidx\.compose\.material|androidx\.compose\.ui\.window\.Dialog|ModalBottomSheet/);
});

test('androidx.activity.compose is imported by the layer runtime only', () => {
  for (const [name, code] of Object.entries({ toaster: kotlin.toaster, blur: kotlin.blur, theme: kotlin.theme, modifiers: read('../src/native/runtime/android/WerewolfModifiers.kt') })) {
    assert.doesNotMatch(code, /androidx\.activity/, name);
  }
  const root = new URL('../src/native/kotlin/', import.meta.url);
  const emitter = fs.readFileSync(new URL('emit.mjs', root), 'utf8');
  assert.doesNotMatch(emitter, /androidx\.activity/);
  for (const [name, code] of Object.entries({ layers: kotlin.layers })) assert.match(code, /androidx\.activity\.compose\.BackHandler/, name);
});

test('the dependency policy and the Android consumer name androidx.activity:activity-compose', () => {
  const policy = read('../../../docs/specs/2026-11-08-native-codegen-design.md');
  assert.match(policy, /androidx\.activity:activity-compose/);
  const gradle = read('../../cli/consumers/native/android/build.gradle.kts');
  assert.match(gradle, /implementation\("androidx\.activity:activity-compose/);
  assert.doesNotMatch(gradle, /androidx\.compose\.material/);
});

test('the toaster keeps the web queue rules: maxVisible 3, stack scale, same id updates in place, polite announcement, default 4000ms', () => {
  assert.match(swift.toaster, /maxVisible: Int = 3/);
  assert.match(kotlin.toaster, /maxVisible: Int = 3/);
  assert.match(swift.toaster, /static let stackScale: CGFloat = 0\.05/);
  assert.match(kotlin.toaster, /const val StackScale = 0\.05f/);
  assert.equal(toastSpec.props.duration.default, 4000);
  assert.match(swift.toaster, /defaultDuration: TimeInterval = 4/);
  assert.match(kotlin.toaster, /defaultDurationMs: Int = 4000/);
  assert.match(swift.toaster, /UIAccessibility\.post\(notification: \.announcement/);
  assert.match(kotlin.toaster, /liveRegion = LiveRegionMode\.Polite/);
  assert.match(swift.toaster, /firstIndex\(where: \{ \$0\.id == id \}\)/);
  assert.match(kotlin.toaster, /indexOfFirst \{ it\.id == id \}/);
  assert.match(swift.toaster, /werewolfBottomInset|bottomInset/);
  assert.match(kotlin.toaster, /LocalWerewolfBottomInset\.current/);
});

test('the toaster sits spacing-lg above the safe area plus the bottom inset, in the layer host', () => {
  assert.match(swift.layers + swift.toaster, /theme\.spacingLg \+ bottomInset/);
  assert.match(kotlin.layers + kotlin.toaster, /theme\.spacingLg \+ bottomInset/);
});

test('Android backdrop blur: an internal flag, off by default, a GraphicsLayer and RenderEffect on API 31, a solid fallback below it', () => {
  const code = kotlin.blur;
  assert.match(code, /internal object WerewolfSpike \{\s+var backdropBlur: Boolean = false/);
  assert.match(code, /internal fun Modifier\.werewolfBackdropBlur\(/);
  assert.match(code, /Build\.VERSION_CODES\.S/);
  assert.match(code, /rememberGraphicsLayer\(\)/);
  assert.match(code, /BlurEffect\(/);
  assert.match(code, /setToSaturation\(/);
  assert.match(code, /theme\.blurMaterialThin/);
  assert.match(code, /theme\.saturateMaterialThin/);
  assert.match(code, /theme\.colorBackgroundMaterialThin/);
  assert.match(code, /theme\.colorBorderMaterialEdge/);
  assert.match(code, /theme\.colorBackgroundSurface/);
});

test('the Android consumer has a backdrop blur spike screen and no generated component uses the modifier', () => {
  const spike = read('../../cli/consumers/native/android/src/main/kotlin/dev/werewolfui/gallery/BackdropBlurSpike.kt');
  assert.match(spike, /fun BackdropBlurSpike\(/);
  assert.match(spike, /WerewolfSpike\.backdropBlur = true/);
  assert.match(spike, /LazyColumn|verticalScroll/);
  assert.match(spike, /darkTheme = false/);
  assert.match(spike, /darkTheme = true/);
  assert.match(spike, /werewolfBackdropBlur\(/);
  const emitters = ['../src/native/kotlin/emit.mjs', '../src/native/swift/emit.mjs'].map(read).join('\n');
  assert.doesNotMatch(emitters, /werewolfBackdropBlur/);
  const generated = fs.readdirSync(new URL('./golden/android/', import.meta.url));
  for (const name of generated) assert.doesNotMatch(read(`./golden/android/${name}`), /werewolfBackdropBlur/, name);
});

test('the layer runtime has no hardcoded color and references only tokens by theme', () => {
  for (const [platform, files] of Object.entries(both)) {
    for (const code of files) {
      assert.doesNotMatch(code, /Color\(\s*\.sRGB|Color\(red:|Color\(0x|0xFF[0-9A-Fa-f]{6}|Color\.(Black|White|Red)\b|\.black\b|\.white\b/, platform);
      assert.ok(code.length > 0, `${platform} file exists`);
    }
  }
});

test('the layer host passes the resolved bottom inset down to its content on both platforms', () => {
  assert.match(swift.layers, /let resolvedBottomInset = explicitInset > 0 \? explicitInset : reportedInset/);
  assert.match(swift.layers, /content\s+\.environment\(\\\.werewolfBottomInset, resolvedBottomInset\)/);
  assert.match(swift.layers, /WerewolfToastStack\(toaster: toaster, bottomInset: resolvedBottomInset\)/);
  assert.match(kotlin.layers, /val explicitInset = LocalWerewolfBottomInset\.current/);
  assert.match(kotlin.layers, /val resolvedBottomInset = if \(explicitInset > 0\.dp\) explicitInset else reported/);
  assert.match(kotlin.layers, /CompositionLocalProvider\(LocalWerewolfBottomInset provides resolvedBottomInset\) \{\s+WerewolfBackdropSource\(content\)/);
  assert.match(kotlin.layers, /WerewolfToastHost\(toaster, reported\)/);
});

test('Android popover and tooltip place their surface in absolute coordinates, so RTL does not mirror it', () => {
  assert.doesNotMatch(kotlin.layers, /\.offset \{ (placement\.offset|origin) \}/);
  assert.match(kotlin.layers, /\.absoluteOffset \{ placement\.offset \}/);
  assert.match(kotlin.layers, /\.absoluteOffset \{ origin \}/);
  assert.equal((kotlin.layers.match(/contentAlignment = AbsoluteAlignment\.TopLeft/g) ?? []).length, 2);
});

test('Android toast honours the accessibility timeout and keeps its close icon at icon size', () => {
  assert.match(kotlin.toaster, /accessibility\?\.calculateRecommendedTimeoutMillis\(/);
  assert.match(kotlin.toaster, /var remaining by remember\(item\.revision, timeoutMs\) \{ mutableStateOf\(timeoutMs\) \}/);
  assert.doesNotMatch(kotlin.toaster, /\.size\(theme\.sizeTargetMin\)/);
  assert.match(kotlin.toaster, /\.werewolfHitArea\(\)\n\s+\.clickable\(role = Role\.Button\) \{ toaster\.dismiss\(item\.id\) \}\n\s+\.size\(theme\.sizeIconMd\)/);
});

test('the iOS dialog follows the state it was opened from and leaves with the view that opened it', () => {
  const code = swift.layers;
  // The host draws live content that the presenting view feeds on each body run, not a closure taken once.
  assert.doesNotMatch(code, /content: \{ AnyView\(surface\(\)\) \}/);
  assert.match(code, /final class WerewolfLiveContent: ObservableObject/);
  assert.match(code, /func feed\(_ view: AnyView, title: String\) \{[\s\S]*?DispatchQueue\.main\.async/);
  assert.match(code, /live\?\.feed\(AnyView\(surface\(\)\), title: title\)\n\s+return content/);
  assert.match(code, /@ObservedObject private var live: WerewolfLiveContent/);
  assert.match(code, /\.onDisappear \{\n\s+guard let id = entryID else \{ return \}\n\s+center\?\.close\(id, after: 0\)/);
});

test('the Android scrim catches touches but is not a TalkBack stop', () => {
  const code = runtime('android', 'WerewolfLayers.kt');
  assert.match(code, /\{ if \(spec\.dismissOnScrim\) spec\.onDismissRequest\(\) \}\s+(\/\/[^\n]*\n\s+)*\.semantics \{ hideFromAccessibility\(\) \}/);
  assert.match(code, /BackHandler\(enabled = !entry\.closing\) \{ spec\.onDismissRequest\(\) \}/);
});

test('the Android ColorPicker opens its panel in a sheet, as on iOS', () => {
  const code = runtime('android', 'WerewolfColorPickerRuntime.kt');
  assert.match(code, /WerewolfPresent\(\s+open = isOpen && enabled,\s+layer = WerewolfLayer\.Sheet,/);
  assert.doesNotMatch(code, /if \(isOpen\) \{\s+WerewolfColorPickerPanel\(/);
});

test('Sheet and Dialog content is marked as inside a layer', () => {
  assert.equal(swift.layers.match(/\.environment\(\\\.werewolfInLayer, true\)/g)?.length, 2);
  assert.equal(kotlin.layers.match(/LocalWerewolfInLayer provides true/g)?.length, 2);
});
