# Native range and continuous controls (Slider, Rating, ColorPicker): addendum

Date: 2026-11-19. Status: addendum proposed; awaiting Joey's answers; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-19-native-chart-design.md](2026-11-19-native-chart-design.md).

## Why now

`Slider`, `Rating` and `ColorPicker` are the interactive value-picking controls left out of wave N1. All three combine token-bound visual chrome with touch drag gestures, repeated or continuous geometry, and adjustable accessibility semantics. Chart addendum answer 1 also established a strict system rule that custom haptics are restricted to Chart scrubbing unless another component requests and justifies them in its own addendum. Fixing the gesture boundary, v1 scope and runtime helpers now lets `Slider` land cleanly first, unblocking `ColorPicker` right behind it.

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
- Chart addendum answer 1 restricts haptics to chart scrubbing unless a component's own addendum proposes otherwise.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Slider (build first)

- **v1 scope:** Single-thumb horizontal slider only (`value: Double` / `Float`, `defaultValue`, `onValueChange`, `onValueCommit`, `min`, `max`, `step`, `variant: default|steps`, `disabled`). Deferred to v2: two-thumb range mode (`thumbLabels`), `orientation: vertical`, `marks`, `showValue`, `formatValue`, `name` and the dragging inverse value tooltip bubble (unless Joey keeps the bubble in v1, Open question 1).
- **Visual tokens:**
  - `track`: 12pt tall `radius-full` bar in `color-background-gray` (flat fill matching `Progress` and `Switch`, with `inset-shadow` deferred per `binding-properties.json`, Open question 5).
  - `range`: 12pt tall `radius-full` fill in `color-accent` from leading edge to thumb center (`color-icon-disabled` when disabled).
  - `thumb`: 16pt wide by 24pt tall raised key (`radius-inner`, `color-background-raised`, `border-width` `color-border`, `shadow-low`, `scale-pressed` while dragging; `color-background-disabled` when disabled).
  - `grip`: 2pt by 12pt `radius-full` centered line inside the thumb (`color-text-tertiary` at rest, `color-accent` while dragging or focused, `color-icon-disabled` when disabled).
  - `indicator` (`variant: .steps`): 1pt by 6pt ticks placed `spacing-xs` below the track at each `step` (up to 21 ticks, falling back to 4 intervals when unspecified, matching web), colored `color-accent` at the active value and `color-icon-secondary` elsewhere.
- **Gesture and hit target:** Each thumb extends its touch target to `size-target-min` (44pt/44dp). The runtime `WerewolfSliderGesture` claims horizontal drags using the horizontal-first dominance check (so sliders inside a `ScrollView` or `Sheet` do not block vertical scrolling) and supports tap-on-track to jump to a position, firing `onValueChange` continuously while dragging and `onValueCommit` once on release or tap end. Snaps to `step` when `variant == .steps` (or rounds to `step` on release/step change).
- **Accessibility:** Exposes a single adjustable slider element: iOS `.accessibilityValue` + `.accessibilityAdjustableAction` (increment/decrement by `step`); Android `semantics { progressBarRangeInfo = ProgressBarRangeInfo(value, min..max); setProgress { ... } }` so VoiceOver swipe up/down and TalkBack volume-key/swipe gestures step cleanly.

### 2. Rating

- **v1 scope:** Whole-star rating (`value`, `defaultValue`, `onValueChange`, `max` default 5, `size: sm|md|lg`, `readOnly`, `disabled`). Deferred to v2: `allowHalf` (requires a partial clipped star fill or custom shader/clip mask), `itemLabel`, `valueText`, `locale`, `name` and `required`.
- **Tokens and glyphs:**
  - Star cells occupy `size-target-min` by `size-target-min` (44pt/44dp) spaced by `spacing-xs`, `radius-inner`, with star icon `16pt` (`sm` and `md`) or `20pt` (`lg`) from `size-icon-md` / `size-icon-lg`.
  - Unfilled stars use the outline `star` glyph (`color-icon-secondary`, or `color-icon-disabled` when disabled); filled stars (`index < value`) use `star-filled` (`color-warning`, or `color-icon-disabled` when disabled). Color is never the only state cue: outline vs filled shape always differs.
- **Interaction and accessibility:**
  - When `readOnly == true`: collapses into one non-interactive `accessibilityElement` / merged semantics block with image/text reading (`"Rated X of Y stars"`, or `"No rating yet"` for 0), zero tap targets and zero focus stops.
  - When interactive: each star is tappable (plus optional horizontal drag across stars, Open question 3). Exposes either one adjustable group element (VoiceOver `.accessibilityAdjustableAction` / TalkBack `setProgress` stepping 1..`max`, clean for 5-star selection) or individual radio buttons with `selected` state on the active star.

### 3. ColorPicker (built after Slider)

- **Sheet presentation on phones:** Mirrors the web spec's mobile rule ("Below md the panel opens as a Sheet from the bottom"): `variant: .input` and `variant: .swatch` render the spec-driven trigger button (`size: sm|md|lg|xl`, `disabled`, `invalid`, `triggerLabel`, `swatch` preview square in `radius-inner` + `border-width` `color-border-strong`), and tapping opens a `WerewolfSheet(size: .lg)` containing the picking surface (`title` prop or accessible label as the Sheet title). `variant: .inline` embeds the picking surface directly in place for host screens or sheets.
- **Picking surface (`WerewolfColorArea` and `WerewolfHueSlider` in runtime):**
  - `area`: 8:5 aspect ratio canvas (`radius-inner`) drawing the HSV saturation (x) and brightness (y) gradient for the retained hue, plus a 16pt `areaThumb` circle (`color-background-raised`, `color-border-strong`, `shadow-low`) with `size-target-min` hit area. Dragging inside `area` claims 2D pointer motion cleanly (`detectDragGestures` / `DragGesture(minimumDistance: 0)`) without accidentally swiping the enclosing `WerewolfSheet` closed (the native twin of `data-sheet-swipe-ignore`).
  - `hue`: 12pt `radius-full` rainbow hue rail using the `Slider` horizontal drag runtime and `hueThumb`. Retaining hue internally when saturation or brightness hits 0 prevents jumping back to red when sliding back up, matching the web rule.
  - `hexField`: composes `WerewolfInput` (`font-family-mono`, swatch leading preview, `maxLength: 7`, optional via `showHexField`). Accepts 3-digit or 6-digit hex with or without `#`, commits lowercase `#rrggbb` on Done/blur, and shows `hexError` / `invalid` state while malformed.
  - `swatches`: wrapping grid of `size-element-lg` (44pt/44dp) preset swatch buttons (`radius-inner`, `color-border-strong` border, selected ring/check cue) when `swatches` is non-empty.
- **Pure color math in runtime:** `WerewolfColorMath` (HSV <-> RGB <-> `#rrggbb` normalization and validation) lives in handwritten runtime with committed test vectors shared across platforms. Generated views never embed hardcoded hex values; dynamic color fills come strictly from the runtime `value` state, matching the web spec.
- **iOS system `ColorPicker` vs unified Werewolf Sheet (Open question 4):** System `ColorPicker` on iOS opens an OS modal swatch/grid that ignores Werewolf tokens (`hexField`, `swatches`, `inline` variant, `onValueCommit` distinction, and sheet title/children). Using our runtime canvas inside `WerewolfSheet` on both platforms matches Chart's unified-canvas decision and keeps `inline`, `swatches` and `hexField` identical across web, iOS and Android.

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
| Slider | `WerewolfSlider(label: String, value: Double? = nil, defaultValue: Double = 0, onValueChange: ((Double) -> Void)? = nil, onValueCommit: ((Double) -> Void)? = nil, min: Double = 0, max: Double = 100, step: Double = 1, variant: WerewolfSliderVariant = .default)` | `@Composable WerewolfSlider(label: String, modifier: Modifier = Modifier, value: Float? = null, defaultValue: Float = 0f, onValueChange: ((Float) -> Unit)? = null, onValueCommit: ((Float) -> Unit)? = null, min: Float = 0f, max: Float = 100f, step: Float = 1f, variant: WerewolfSliderVariant = WerewolfSliderVariant.Default, enabled: Boolean = true)` |
| Rating | `WerewolfRating(label: String, value: Int? = nil, defaultValue: Int = 0, onValueChange: ((Int) -> Void)? = nil, max: Int = 5, size: WerewolfRatingSize = .md, readOnly: Bool = false)` | `@Composable WerewolfRating(label: String, modifier: Modifier = Modifier, value: Int? = null, defaultValue: Int = 0, onValueChange: ((Int) -> Unit)? = null, max: Int = 5, size: WerewolfRatingSize = WerewolfRatingSize.Md, readOnly: Boolean = false, enabled: Boolean = true)` |
| ColorPicker | `WerewolfColorPicker(label: String, value: String? = nil, defaultValue: String = "#111111", onValueChange: ((String) -> Void)? = nil, onValueCommit: ((String) -> Void)? = nil, isPresented: Binding<Bool>? = nil, variant: WerewolfColorPickerVariant = .input, size: WerewolfColorPickerSize = .md, triggerLabel: String? = nil, swatches: [String] = [], showHexField: Bool = true, invalid: Bool = false, title: String? = nil)` | `@Composable WerewolfColorPicker(label: String, modifier: Modifier = Modifier, value: String? = null, defaultValue: String = "#111111", onValueChange: ((String) -> Unit)? = null, onValueCommit: ((String) -> Unit)? = null, open: Boolean? = null, onOpenChange: ((Boolean) -> Unit)? = null, variant: WerewolfColorPickerVariant = WerewolfColorPickerVariant.Input, size: WerewolfColorPickerSize = WerewolfColorPickerSize.Md, triggerLabel: String? = null, swatches: List<String> = emptyList(), showHexField: Boolean = true, invalid: Boolean = false, enabled: Boolean = true, title: String? = nil)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| Slider `value` (single number), `defaultValue`, `onValueChange`, `onValueCommit`, `min`, `max`, `step`, `variant` (`default`, `steps`), `disabled` | Kept (single thumb in v1) |
| Slider range mode (two thumbs), `orientation: vertical`, `marks`, `showValue`, `formatValue`, `thumbLabels`, `name` | Deferred (single-thumb v1 first; value bubble per Open question 1) |
| Rating `value` (integer), `defaultValue`, `onValueChange`, `max`, `size`, `readOnly`, `disabled` | Kept |
| Rating `allowHalf`, `itemLabel`, `valueText`, `locale`, `name`, `required` | Deferred |
| ColorPicker `value`, `defaultValue`, `onValueChange`, `onValueCommit`, `open`, `defaultOpen`, `onOpenChange`, `variant` (`input`, `swatch`, `inline`), `triggerLabel`, `size`, `swatches`, `showHexField`, `hexLabel`, `hexPlaceholder`, `hexError`, `title`, `disabled`, `invalid`, `areaLabel`, `hueLabel`, `saturationLabel`, `brightnessLabel` | Kept (opens in `WerewolfSheet(size: .lg)` on phones) |
| ColorPicker `align` (popover alignment), `name` (hidden input) | Web / popover only (deferred) |

## Testing

1. **Spec and vocabulary.** Validate `star` and `star-filled` glyphs on both icon runtimes, `range` and `rate` behavior schemas, `swatches` type mapping and invalid-spec checks (`WW_NATIVE_SPEC`).
2. **Goldens and structural lint.** Goldens for `WerewolfSlider`, `WerewolfRating` and `WerewolfColorPicker` on both platforms; verify `werewolfHitArea()` on thumbs, stars, swatch buttons and trigger; verify zero hardcoded color tokens in generated code and zero Compose component-library imports.
3. **Color math vectors.** Port HSV <-> RGB <-> `#rrggbb` conversion vectors (edge hues 0/360, black `#000000`, white `#ffffff`, grays keeping hue, 3-digit `#7cf` expansion, uppercase normalization, invalid hex rejection) and verify Swift + Kotlin parity tests run in the **Native** workflow.
4. **Runtime and accessibility checks.** Verify `Slider` registers `accessibilityAdjustableAction` / `setProgress` and uses horizontal-first drag slop; verify `Rating(readOnly = true)` has zero clickable/focusable children; verify `ColorPicker` drag does not propagate upward to dismiss `WerewolfSheet`.
5. **Manual gate.** On devices (iOS 16+, Android API 24+): Slider inside a `ScrollView` and `Sheet`, VoiceOver/TalkBack adjustable stepping on Slider and Rating, `ColorPicker` 2D area drag inside a `WerewolfSheet` without triggering Sheet swipe-to-dismiss, `hexField` keyboard avoidance inside Sheet, and both light and dark themes.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| 2D drag in `ColorPicker` area triggers `WerewolfSheet` vertical swipe-to-dismiss | Sheet closes while user drags toward dark/light edge | Isolate area pointer input (`detectDragGestures` / high-priority `DragGesture`), matching web `data-sheet-swipe-ignore` |
| `Slider` horizontal drag inside `ScrollView` feels sticky on iOS 16 | Vertical page scroll catches or stalls | Reuse `WerewolfSwipe` / `WerewolfScrub` horizontal-first dominance check; tune in device gate |
| Missing `inset-shadow` makes `Slider` track visually flat | Track looks like `Progress` bar instead of recessed web track | Highlight explicitly in Open question 5 and list under "Different on iOS and Android" if kept flat |

## Open questions for Joey

1. **Slider v1 scope and value bubble.** Confirm single-thumb horizontal only in v1 (deferring two-thumb range and vertical to v2), and decide whether the inverse value tooltip bubble while dragging ships in v1 or waits for v2? *Recommendation:* single-thumb horizontal in v1 with the inverse value bubble shown while dragging (`showValue` text beside track deferred to v2).
2. **Haptics on Slider and Rating.** Chart addendum answer 1 restricted haptics to chart scrubbing. Should `Slider` and `Rating` keep zero haptics, or emit a selection tick on discrete `Slider(variant: .steps)` / `Rating` star changes? *Recommendation:* keep zero haptics in v1 to preserve Chart answer 1 unless Joey explicitly wants discrete step ticks.
3. **Rating gesture and half stars.** On interactive `Rating`, should touch support tap-only per star or tap plus horizontal drag across stars? Also confirm deferring `allowHalf` to v2? *Recommendation:* tap + horizontal drag across stars (standard mobile star pattern) and defer `allowHalf` to v2.
4. **ColorPicker on iOS.** Should `ColorPicker` use our unified `WerewolfSheet` + `WerewolfColorArea` canvas + `hexField` + `swatches` on both iOS and Android (matching Chart), or wrap iOS system `ColorPicker` (ignores `swatches`, `hexField`, `inline` and Werewolf tokens)? *Recommendation:* unified Werewolf Sheet + canvas on both platforms so `inline`, `swatches`, `hexField` and `onValueCommit` stay consistent.
5. **Slider recessed rail (`inset-shadow`).** `inset-shadow` is currently `native: deferred` in `binding-properties.json`, and `Progress` and `Switch` draw flat `color-background-gray` tracks. Keep the `Slider` track flat `color-background-gray` on native (deferred), or draw an inner shadow inside the `Slider` runtime? *Recommendation:* keep it flat `color-background-gray` like `Progress` and `Switch`, and revisit all three together if native inner shadows are added later.

## Suggested order of work

None of this starts before Joey answers the five questions above. In order, each its own commit: (a) vocabulary commit (`star` and `star-filled` glyphs on both `WerewolfIcons` runtimes + `range` / `rate` behavior definitions + tests); (b) `WerewolfSliderRuntime` + `WerewolfSlider`; (c) `WerewolfRating`; (d) `WerewolfColorMath` vectors + `WerewolfColorPickerRuntime` + `WerewolfColorPicker`; (e) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-range-controls-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, `components/{slider,rating,color-picker}.spec.json`, `packages/core/src/native/`, `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
