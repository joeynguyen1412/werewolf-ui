# Native range and continuous controls (Slider, Rating, ColorPicker): addendum

Date: 2026-11-19. Status: addendum proposed; Joey answered the five open questions on 2026-11-19 (see [Joey's answers](#joeys-answers-2026-11-19)) and this version follows them; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-19-native-chart-design.md](2026-11-19-native-chart-design.md).

## Why now

`Slider`, `Rating` and `ColorPicker` are the interactive value-picking controls left out of wave N1. All three combine token-bound visual chrome with touch drag gestures, repeated or continuous geometry, and adjustable accessibility semantics. The native haptics rule (2026-11-19) also aligns discrete value snapping across `Chart`, `Slider` (`variant: .steps`) and `Rating` with throttling and an opt-out `haptics` prop. Fixing the gesture boundary, v1 scope and runtime helpers now lets `Slider` land cleanly first, unblocking `ColorPicker` right behind it.

## Scope

In: v1 native designs for `Slider` (single-thumb horizontal), `Rating` (whole stars, interactive and `readOnly`), and `ColorPicker` (`input`, `swatch` and `inline` inside `WerewolfSheet`); shared horizontal-first drag gesture and canvas math rules; minimal vocabulary additions (`range` / `rate` behaviors, `star` and `star-filled` glyphs); tests; what is deferred.

Out: any implementation; two-thumb range `Slider` and vertical `Slider`; `Rating allowHalf`; alpha channel in `ColorPicker`; iPad popover mode for `ColorPicker` (`Popover` addendum covers anchored panels separately). Decisions already made in the 2026-11-08, overlay, List and Chart addenda are not reopened.

## What is true today

- `origin/main` at `dc3f449` generates `WerewolfSheet`, `WerewolfInput`, `WerewolfProgress` and `WerewolfSwitch`.
- `components/binding-properties.json` marks `inset-shadow` as `native: deferred`; `bevel-raised` is paused (2026-11-16), and native `Progress` and `Switch` draw flat `color-background-gray` rails.
- `List` (`WerewolfSwipe`) and `Chart` (`WerewolfScrub`) share one horizontal-first drag rule: a drag claiming horizontal movement uses an 8pt to 16pt slop and yields vertical-first movement to the enclosing `ScrollView` / `verticalScroll` parent.
- `components/spec.schema.json` has six glyphs (`check`, `minus`, `plus`, `x`, `chevron-end`, `chevron-down`) and no star glyph.
- `slider.spec.json` defines 15 props (`value`, `defaultValue`, `onValueChange`, `onValueCommit`, `min=0`, `max=100`, `variant: default|steps`, `marks`, `step=1`, `orientation`, `disabled`, `name`, `thumbLabels`, `showValue`, `formatValue`).
- `rating.spec.json` defines 13 props (`value`, `defaultValue=0`, `onValueChange`, `max=5`, `size: sm|md|lg`, `readOnly`, `disabled`, `name`, `required`, `itemLabel`, `valueText`, `allowHalf`, `locale`).
- `color-picker.spec.json` defines 25 props (`value`, `defaultValue="#111111"`, `onValueChange`, `onValueCommit`, `open`, `defaultOpen=false`, `onOpenChange`, `variant: input|swatch|inline`, `triggerLabel`, `size`, `swatches`, `showHexField=true`, `align`, `areaLabel`, `hueLabel`, `saturationLabel`, `brightnessLabel`, `hexLabel`, `hexPlaceholder`, `hexError`, `title`, `children`, `disabled`, `invalid`, `name`), and already renders as a bottom `Sheet` below `md` on web.
- Native haptics rule (Joey, 2026-11-19): haptics are permitted only where the platform expects them (long press opening a menu, and drag-snapping onto discrete values), throttled and with an opt-out `haptics` prop (default `true`). Continuous dragging without discrete steps emits no haptic.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Slider (build first)

- **v1 scope (Joey answer 1):** Single-thumb horizontal slider only (`value: Double` / `Float`, `defaultValue`, `onValueChange`, `onValueCommit`, `min`, `max`, `step`, `variant: default|steps`, `disabled`, native-only `haptics`), showing the inverse value tooltip bubble (`color-background-inverse`, `color-text-inverse`, `radius-element`, `shadow-med`, `spacing-sm`, `spacing-xs`, `duration-fast`, `ease-enter`) while dragging. Deferred to v2: two-thumb range mode (`thumbLabels`), `orientation: vertical`, `marks`, `showValue` beside the track, `formatValue` and `name`.
- **Visual tokens:**
  - `track`: 12pt tall `radius-full` bar in `color-background-gray` (flat fill matching `Progress` and `Switch`, with `inset-shadow` remaining `native: deferred`, Joey answer 5).
  - `range`: 12pt tall `radius-full` fill in `color-accent` from leading edge to thumb center (`color-icon-disabled` when disabled).
  - `thumb`: 16pt wide by 24pt tall raised key (`radius-inner`, `color-background-raised`, `border-width` `color-border`, `shadow-low`, `scale-pressed` while dragging; `color-background-disabled` when disabled).
  - `grip`: 2pt by 12pt `radius-full` centered line inside the thumb (`color-text-tertiary` at rest, `color-accent` while dragging or focused, `color-icon-disabled` when disabled).
  - `indicator` (`variant: .steps`): 1pt by 6pt ticks placed `spacing-xs` below the track at each `step` (up to 21 ticks, falling back to 4 intervals when unspecified, matching web), colored `color-accent` at the active value and `color-icon-secondary` elsewhere.
- **Gesture, hit target and haptics (Joey answer 2):** Each thumb extends its touch target to `size-target-min` (44pt/44dp). The runtime `WerewolfSliderGesture` claims horizontal drags using the horizontal-first dominance check (so sliders inside a `ScrollView` or `Sheet` do not block vertical scrolling) and supports tap-on-track to jump to a position, firing `onValueChange` continuously while dragging and `onValueCommit` once on release or tap end. Snaps to `step` when `variant == .steps`. When `variant == .steps` and `haptics` is true (default `true`), snapping to a new step emits one throttled selection tick (`UISelectionFeedbackGenerator` on iOS, `LocalHapticFeedback` `TextHandleMove` on Android, 50ms throttle matching `WerewolfScrub`) so drag-snapping stays consistent with Chart scrubbing. Continuous `variant == .default` emits **no** haptic.
- **Accessibility:** Exposes a single adjustable slider element: iOS `.accessibilityValue` + `.accessibilityAdjustableAction` (increment/decrement by `step`); Android `semantics { progressBarRangeInfo = ProgressBarRangeInfo(value, min..max); setProgress { ... } }` so VoiceOver swipe up/down and TalkBack volume-key/swipe gestures step cleanly.

### 2. Rating

- **v1 scope (Joey answer 3):** Whole-star rating (`value`, `defaultValue`, `onValueChange`, `max` default 5, `size: sm|md|lg`, `readOnly`, `disabled`, native-only `haptics`). Deferred to v2: `allowHalf` (requires a partial clipped star fill or custom mask), `itemLabel`, `valueText`, `locale`, `name` and `required`.
- **Tokens and glyphs:**
  - Star cells occupy `size-target-min` by `size-target-min` (44pt/44dp) spaced by `spacing-xs`, `radius-inner`, with star icon `16pt` (`sm` and `md`) or `20pt` (`lg`) from `size-icon-md` / `size-icon-lg`.
  - Unfilled stars use the outline `star` glyph (`color-icon-secondary`, or `color-icon-disabled` when disabled); filled stars (`index < value`) use `star-filled` (`color-warning`, or `color-icon-disabled` when disabled). Color is never the only state cue: outline vs filled shape always differs.
- **Interaction, haptics and accessibility (Joey answers 2, 3):**
  - When `readOnly == true`: collapses into one non-interactive `accessibilityElement` / merged semantics block with image/text reading (`"Rated X of Y stars"`, or `"No rating yet"` for 0), zero tap targets and zero focus stops.
  - When interactive: supports both tap per star and horizontal drag across stars. Whenever a drag or tap changes the active star value (and `haptics` is true, default `true`), emit the same throttled selection tick (`UISelectionFeedbackGenerator` / `TextHandleMove`, 50ms throttle) as discrete `Slider(variant: .steps)` and Chart scrubbing. Exposes adjustable stepping (VoiceOver `.accessibilityAdjustableAction` / TalkBack `setProgress` stepping 1..`max`) or individual star buttons with `selected` state on the active star.

### 3. ColorPicker (built after Slider)

- **Sheet presentation on phones (Joey answer 4):** Mirrors the web spec's mobile rule ("Below md the panel opens as a Sheet from the bottom"): `variant: .input` and `variant: .swatch` render the spec-driven trigger button (`size: sm|md|lg|xl`, `disabled`, `invalid`, `triggerLabel`, `swatch` preview square in `radius-inner` + `border-width` `color-border-strong`), and tapping opens a unified `WerewolfSheet(size: .lg)` containing the picking surface (`title` prop or accessible label as the Sheet title) on both iOS and Android (iOS system `ColorPicker` opens an OS sheet that ignores Werewolf tokens and has no hex input). `variant: .inline` embeds the picking surface directly in place for host screens or sheets.
- **Picking surface (`WerewolfColorArea` and `WerewolfHueSlider` in runtime):**
  - `area`: 8:5 aspect ratio canvas (`radius-inner`) drawing the HSV saturation (x) and brightness (y) gradient for the retained hue, plus a 16pt `areaThumb` circle (`color-background-raised`, `color-border-strong`, `shadow-low`) with `size-target-min` hit area. Dragging inside `area` claims 2D pointer motion cleanly (`detectDragGestures` / `DragGesture(minimumDistance: 0)`) without accidentally swiping the enclosing `WerewolfSheet` closed (the native twin of `data-sheet-swipe-ignore`).
  - `hue`: 12pt `radius-full` rainbow hue rail using the `Slider` horizontal drag runtime and `hueThumb`. Retaining hue internally when saturation or brightness hits 0 prevents jumping back to red when sliding back up, matching the web rule.
  - `hexField`: composes `WerewolfInput` (`font-family-mono`, swatch leading preview, `maxLength: 7`, optional via `showHexField`). Accepts 3-digit or 6-digit hex with or without `#`, commits lowercase `#rrggbb` on Done/blur, and shows `hexError` / `invalid` state while malformed.
  - `swatches`: wrapping grid of `size-element-lg` (44pt/44dp) preset swatch buttons (`radius-inner`, `color-border-strong` border, selected ring/check cue) when `swatches` is non-empty.
- **Pure color math in runtime:** `WerewolfColorMath` (HSV <-> RGB <-> `#rrggbb` normalization and validation) lives in handwritten runtime with committed test vectors shared across platforms. Generated views never embed hardcoded hex values; dynamic color fills come strictly from the runtime `value` state, matching the web spec.

### 4. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** Direct finger tracking on `Slider`, `Rating` and `ColorPicker` stays 1:1 (direct manipulation). Thumb press scale (`scale-pressed`) and value tooltip fade drop scale/offset transitions under `WerewolfMotion.reduced` / `rememberReduceMotion()`.
- **Right to left:** `Slider` track start/end and `Rating` star order mirror automatically with layout direction (`@Environment(\.layoutDirection)` / `LocalLayoutDirection`), including horizontal drag delta direction. `ColorPicker` hue rail mirrors along the leading/trailing axis while HSV coordinates follow standard visual mapping or layout direction consistently with the thumb.
- **Dark and light:** All frame, track, border, thumb and disabled colors read `WerewolfTokens` dynamically. In `ColorPicker`, `areaThumb` and `hueThumb` pair `color-background-raised` with `color-border-strong` so the thumb stays visible over both `#000000` and `#ffffff`.
- **Largest text:** Every label, `hexField` and error text scales in `pt` / `sp`; `Rating` star hit targets remain at least `size-target-min`; `swatches` wrap cleanly inside `WerewolfSheet` so nothing clips at font scale 2.0.

## Vocabulary: the smallest addition

1. **Two new glyphs (`star`, `star-filled`):** Added to `components/spec.schema.json` and `WerewolfIcons.swift` / `WerewolfIcons.kt` in their own first vocabulary commit (with a glyph test).
2. **Behavior key `range` (or `drag`):** Binds `value`, `default`, `event` (`onValueChange`), `commit` (`onValueCommit`), `min`, `max`, `step`, `disabled` for `Slider` without encoding drag math in the spec.
3. **Behavior key `rate`:** Binds `value`, `default`, `event` (`onValueChange`), `max`, `readOnly`, `disabled` over a repeated star `item` tree for `Rating`, drawing `star-filled` up to the current value.
4. **Type-table entries (if needed):** `swatches` (`[String]` / `List<String>`) in `mapping/naming.mjs`, plus `ColorPicker` composing `Slider`-style rail, `Sheet` and `Input` via `native.requires`.
5. **Runtime files:** `WerewolfSliderRuntime.swift/.kt` (horizontal-first track drag, step snapping, `Slider` accessibility helpers), `WerewolfColorPickerRuntime.swift/.kt` (`WerewolfColorMath` HSV/hex conversion + `WerewolfColorArea` canvas + `WerewolfHueBar` canvas + `WerewolfFlowLayout` for swatches). No third-party dependency; Compose uses `compose.ui`, `foundation`, `animation` and `runtime` only.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Slider | `WerewolfSlider(label: String, value: Double? = nil, defaultValue: Double = 0, onValueChange: ((Double) -> Void)? = nil, onValueCommit: ((Double) -> Void)? = nil, min: Double = 0, max: Double = 100, step: Double = 1, variant: WerewolfSliderVariant = .default, haptics: Bool = true)` | `@Composable WerewolfSlider(label: String, modifier: Modifier = Modifier, value: Float? = null, defaultValue: Float = 0f, onValueChange: ((Float) -> Unit)? = null, onValueCommit: ((Float) -> Unit)? = null, min: Float = 0f, max: Float = 100f, step: Float = 1f, variant: WerewolfSliderVariant = WerewolfSliderVariant.Default, haptics: Boolean = true, enabled: Boolean = true)` |
| Rating | `WerewolfRating(label: String, value: Int? = nil, defaultValue: Int = 0, onValueChange: ((Int) -> Void)? = nil, max: Int = 5, size: WerewolfRatingSize = .md, readOnly: Bool = false, haptics: Bool = true)` | `@Composable WerewolfRating(label: String, modifier: Modifier = Modifier, value: Int? = null, defaultValue: Int = 0, onValueChange: ((Int) -> Unit)? = null, max: Int = 5, size: WerewolfRatingSize = WerewolfRatingSize.Md, readOnly: Boolean = false, haptics: Boolean = true, enabled: Boolean = true)` |
| ColorPicker | `WerewolfColorPicker(label: String, value: String? = nil, defaultValue: String = "#111111", onValueChange: ((String) -> Void)? = nil, onValueCommit: ((String) -> Void)? = nil, isPresented: Binding<Bool>? = nil, variant: WerewolfColorPickerVariant = .input, size: WerewolfColorPickerSize = .md, triggerLabel: String? = nil, swatches: [String] = [], showHexField: Bool = true, invalid: Bool = false, title: String? = nil)` | `@Composable WerewolfColorPicker(label: String, modifier: Modifier = Modifier, value: String? = null, defaultValue: String = "#111111", onValueChange: ((String) -> Unit)? = null, onValueCommit: ((String) -> Unit)? = null, open: Boolean? = null, onOpenChange: ((Boolean) -> Unit)? = null, variant: WerewolfColorPickerVariant = WerewolfColorPickerVariant.Input, size: WerewolfColorPickerSize = WerewolfColorPickerSize.Md, triggerLabel: String? = null, swatches: List<String> = emptyList(), showHexField: Boolean = true, invalid: Boolean = false, enabled: Boolean = true, title: String? = nil)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| Slider `value` (single number), `defaultValue`, `onValueChange`, `onValueCommit`, `min`, `max`, `step`, `variant` (`default`, `steps`), `disabled`, dragging value bubble | Kept (single thumb in v1) |
| Slider `haptics` | Native only (default `true`; active only on `variant: .steps`, throttled at 50ms) |
| Slider range mode (two thumbs), `orientation: vertical`, `marks`, `showValue` beside track, `formatValue`, `thumbLabels`, `name` | Deferred (v2) |
| Rating `value` (integer), `defaultValue`, `onValueChange`, `max`, `size`, `readOnly`, `disabled` | Kept (tap + horizontal drag) |
| Rating `haptics` | Native only (default `true`; throttled at 50ms) |
| Rating `allowHalf`, `itemLabel`, `valueText`, `locale`, `name`, `required` | Deferred |
| ColorPicker `value`, `defaultValue`, `onValueChange`, `onValueCommit`, `open`, `defaultOpen`, `onOpenChange`, `variant` (`input`, `swatch`, `inline`), `triggerLabel`, `size`, `swatches`, `showHexField`, `hexLabel`, `hexPlaceholder`, `hexError`, `title`, `disabled`, `invalid`, `areaLabel`, `hueLabel`, `saturationLabel`, `brightnessLabel` | Kept (opens in unified `WerewolfSheet(size: .lg)` on phones) |
| ColorPicker `align` (popover alignment), `name` (hidden input) | Web / popover only (deferred) |

## Testing

1. **Spec and vocabulary.** Validate `star` and `star-filled` glyphs on both icon runtimes, `range` and `rate` behavior schemas, `swatches` type mapping and invalid-spec checks (`WW_NATIVE_SPEC`).
2. **Goldens and structural lint.** Goldens for `WerewolfSlider`, `WerewolfRating` and `WerewolfColorPicker` on both platforms; verify `werewolfHitArea()` on thumbs, stars, swatch buttons and trigger; verify zero hardcoded color tokens in generated code and zero Compose component-library imports.
3. **Color math vectors.** Port HSV <-> RGB <-> `#rrggbb` conversion vectors (edge hues 0/360, black `#000000`, white `#ffffff`, grays keeping hue, 3-digit `#7cf` expansion, uppercase normalization, invalid hex rejection) and verify Swift + Kotlin parity tests run in the **Native** workflow.
4. **Runtime and accessibility checks.** Verify `Slider` registers `accessibilityAdjustableAction` / `setProgress` and uses horizontal-first drag slop; verify selection haptics fire only on `Slider(variant: .steps)` and `Rating` star changes (never on continuous `Slider(variant: .default)`), honor `haptics = false` and throttle at 50ms; verify `Rating(readOnly = true)` has zero clickable/focusable children; verify `ColorPicker` drag does not propagate upward to dismiss `WerewolfSheet`.
5. **Manual gate.** On devices (iOS 16+, Android API 24+): Slider inside a `ScrollView` and `Sheet`, `.steps` haptic feel vs continuous `.default` silence, dragging value bubble clearance, VoiceOver/TalkBack adjustable stepping on Slider and Rating, Rating tap + drag, `ColorPicker` 2D area drag inside `WerewolfSheet` without triggering Sheet swipe-to-dismiss, `hexField` keyboard avoidance inside Sheet, and both light and dark themes.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| 2D drag in `ColorPicker` area triggers `WerewolfSheet` vertical swipe-to-dismiss | Sheet closes while user drags toward dark/light edge | Isolate area pointer input (`detectDragGestures` / high-priority `DragGesture`), matching web `data-sheet-swipe-ignore` |
| `Slider` horizontal drag inside `ScrollView` feels sticky on iOS 16 | Vertical page scroll catches or stalls | Reuse `WerewolfSwipe` / `WerewolfScrub` horizontal-first dominance check; tune in device gate |
| Missing `inset-shadow` makes `Slider` track visually flat | Track looks like `Progress` bar instead of recessed web track | Accepted (Joey answer 5); consistent with `Progress` and `Switch`, listed under "Different on iOS and Android" |

## Joey's answers (2026-11-19)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Slider v1 scope and value bubble | Single-thumb horizontal only in v1 (two-thumb range and vertical deferred to v2), with the inverse value bubble shown while dragging. |
| 2 | Haptics on Slider and Rating | Yes on discrete step snapping (`Slider` with `variant: .steps` and `Rating`), matching Chart scrubbing for drag-snap consistency across the system, throttled and with an opt-out `haptics` prop. Continuous `Slider` (`variant: .default`) emits no haptic. |
| 3 | Rating gesture and half stars | Support both tap and horizontal drag across stars; defer `allowHalf` to v2. |
| 4 | ColorPicker on iOS | Unified `WerewolfSheet` + `WerewolfColorArea` canvas + `hexField` + `swatches` on both platforms (iOS system `ColorPicker` opens an OS sheet that ignores tokens and lacks hex entry). |
| 5 | Slider recessed rail (`inset-shadow`) | Keep the track flat `color-background-gray`, matching `Progress` and `Switch`. |

## Suggested order of work

In order, each its own commit: (a) vocabulary commit (`star` and `star-filled` glyphs on both `WerewolfIcons` runtimes + `range` / `rate` behavior definitions + tests); (b) `WerewolfSliderRuntime` + `WerewolfSlider`; (c) `WerewolfRating`; (d) `WerewolfColorMath` vectors + `WerewolfColorPickerRuntime` + `WerewolfColorPicker`; (e) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-range-controls-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, `components/{slider,rating,color-picker}.spec.json`, `packages/core/src/native/`, `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
