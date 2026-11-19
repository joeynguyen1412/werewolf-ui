# Native Chart: addendum

Date: 2026-11-19. Status: addendum proposed; the open questions are for Joey ([Open questions](#open-questions-for-joey)); pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `11ced26`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md) ("Dependency policy", "Motion", "Risks"), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), and answers wave N2: Chart natively needs a spec addendum for Joey first, as waves C and List did. The web design it follows is [docs/specs/2026-10-16-chart-design.md](2026-10-16-chart-design.md) and `components/chart.spec.json`.

## Why now

App dashboards on a phone show full-width charts of a fixed height, the legend under the chart, and inspection by scrubbing with a finger, with the value read out above the plot instead of a tooltip (DESIGN.md 9.9: "Charts: full width, a fixed height, the legend under the chart. Axis labels thin out instead of shrinking under `font-size-xs`"). The web Chart is the largest component in the system: eleven typed forms, ordered palette roles, responsive geometry, shared inspection and a semantic data table. The 2026-11-08 design warns that "the generator grows into a second compiler", and Chart is where that happens first if the spec tries to describe a plot. So this document fixes the line between spec and runtime before any code, and picks the smallest first set of forms.

## Scope

In: what is generated and what is runtime; how the plot is drawn on each platform; which forms ship first and which wait; touch inspection; the legend and series visibility; accessibility; motion, right to left, both modes and large text; the new vocabulary; public names; tests; what stays web only.

Out: any implementation; funnel, timeline, cohort, uptime and activity (deferred with reasons); the web data table's native twin (a data Sheet, deferred); pan and zoom; tablet layouts; direct labels with leaders; export. Decisions already made in the 2026-11-08, overlay and List documents are not reopened.

## What is true today

- The web Chart is one component with a required `type` of eleven values and one `data` prop whose type depends on `type` (`ChartRow[]`, `ChartItem[]`, `ChartRange[]`, and so on, `tsType` in the spec). `series` fixes ids and palette positions. Geometry is pure functions in `registry/werewolf/lib/chart/` (`geometry.ts`: `scaleLinear`, `valueDomain`, `stackValues`, `lineSegments`, `smoothPath` (monotone cubic), `donutSector`, `chartTicks`, `niceDomain`, `tickIntervals`; `cartesian.ts`: bar sizes `BAR_SHARE` 0.62, `BAR_MAX` 28, `STACK_MAX` 44, `BAR_GAP` 2, `MARKER_RADIUS` 3; `plot-shared.ts`: `LABEL_CHARACTER` 8 and the pattern and dash tables). Label widths are estimated per character, not measured.
- Web motion for Chart is interaction only (2026-10-16): no entrance trace, count-up or path morphing. The tooltip fades in over `duration-fast` and `ease-enter` and out with `animate-exit-fade`; the plot dims to `opacity-pending` over `duration-medium`; both use `motion-reduce:transition-none`. **There is no chart reveal to reduce**, and the guidelines forbid adding one ("do not animate chart drawing").
- Web touch: a tap pins inspection, a second tap or an outside tap dismisses it, and normal page scrolling stays available.
- Native today has the drawn helpers `WerewolfMeter` (bar, ring, half ring, used by Progress through `kind: "meter"` and `behavior.progress`) and `WerewolfSpinnerArc`, the layer runtime, the list runtime (`WerewolfSwipe`, `werewolfLargeText`), `WerewolfMotion.reduced` / `rememberReduceMotion()`, the font resolver and `werewolfHitArea()`. Native tokens already carry `colorChart1` to `colorChart8`, `colorBackgroundChart1` to `colorBackgroundChart8`, `colorBorderChartMarker`, `shadowLow`, `radiusInner`, `opacitySubtle`, `opacityPending`, `durationFast`, `durationMedium` and the easings (DESIGN.md 5.7: "Swift and Kotlin export the matching `colorChartN` values").
- `chart` has no `structure`, `behavior` or `native` block. Native is generated for 33 components; DataTrend is not one of them.
- The haptics API appears nowhere in the repository, so a haptic here is a first for the system.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. What is generated and what the runtime owns

**Rule: the spec describes what is visible and token-bound, and the public API. The runtime owns every number computed from data and everything a finger touches.** Anything that loops over data, maps a value to a coordinate or reacts to a gesture is runtime. This is the line the overlay addendum drew for layers ("the runtime owns layering, placement, queues, gestures and motion").

| Piece | Generated from `components/chart.spec.json` | Runtime (handwritten, seed independent) |
| --- | --- | --- |
| Public view and types | `WerewolfChart` (props, defaults, initializer, `Binding` or `onX` wiring), `WerewolfChartType`, the `data` enum | `WerewolfChartSeries`, `WerewolfChartRow`, `WerewolfChartItem`, `WerewolfChartLabels` (plain value types) |
| Frame | Root box (`gap` `spacing-md`, `font-family-sans`, `font-size-sm`, `color-text-primary`), the readout row above the plot, the legend row under it, the busy state | |
| Readout text styles | `font-size-xs` and `color-text-secondary` for the row label, `font-size-md` and `color-text-primary` for values, from `tokens` | The readout's content: which row, which series, formatted values |
| Axis and grid colors, type | `color-text-secondary`, `font-size-xs`, grid `color-border`, passed as a `WerewolfChartStyle` value built from the bindings | Everything drawn with them |
| Legend item | `structure.item`: key, label, optional value, min height, pressed overlay, hidden state, hit area (like a List row) | The wrapping layout of items, the key glyph |
| Plot | One `plot` part: its frame size (`height`, full width) | Scales, ticks, nice domains, stacking, monotone paths, areas, bars, sectors, markers, patterns and dashes, hit testing, scrubbing, snapping, haptics |
| Palette | Nothing | `WerewolfChartPalette`: the ordered roles `color-chart-1` to `color-chart-8` and their soft aliases, pinned to `tokens/chart-palette.json` by a test |
| Validation and states | Names of the states | `WerewolfChartModel`: validates data as `model-validation.ts` does and returns valid, empty, all hidden, zero total or invalid; never traps |
| Accessibility | The label and description wiring | Summary text, the audio graph descriptor, adjustable stepping, custom actions |
| Formatting | | Locale compact notation for ticks, `formatValue` and `formatX` hooks, the default UTC date for `time` |

Why the palette is runtime data and not eight bindings: a binding names one token per property per part, and a list of eight ordered roles would need a new binding shape for data that already has an owner (`tokens/chart-palette.json`). The runtime reads the eight `WerewolfTokens` values; a test fails if the list or its order differs from the file. Series identity (dash and pattern tables) is runtime for the same reason.

### 2. Drawing: a canvas on both platforms, no chart framework

| | iOS | Android |
| --- | --- | --- |
| Picked | SwiftUI `Canvas` (iOS 15) with `Path` and `GraphicsContext`, over the runtime's own geometry | `Canvas` composable (compose.foundation) with `Path`, `clipPath`, `PathEffect.dashPathEffect` and `TextMeasurer` text (compose.ui), over the same geometry |
| Rejected | The system chart framework (Swift Charts) | A third-party chart library (Compose has no built-in charts) |

The dependency policy does not decide this by itself. The system chart framework is first-party, the same class as SwiftUI, so the policy ("no third-party dependency in generated code; SwiftUI is system") allows it. On Android nothing is allowed, because nothing exists without a library. What decides it:

1. **The baseline.** The iOS 16 baseline has line, area and bar marks, but the sector mark (the donut) and the selection modifiers arrive in iOS 17. A donut is on the first-forms list, so iOS would draw one form by hand and use the framework for the rest: two engines on one platform.
2. **One geometry across web, iOS and Android.** The web's tick steps, nice domains, monotone curve and bar sizes are the numbers a team sees in its web dashboard. A framework chooses its own ticks and bar widths, so a native chart over the same rows would show different gridlines, and "derive every chart on a screen from the same rows" would not hold across platforms. With the runtime's own port of `geometry.ts`, equivalence can be tested against committed vectors (see Testing). With a framework it cannot.
3. **The look.** The web draws bars that round only the value end, a 2px gap between parts, a per-series dash and pattern identity, and an inspected marker with a white ring and `shadow-low`. Each is a workaround inside a framework and plain path work on a canvas.
4. **Android is a canvas regardless**, so a framework on iOS would leave one platform as the exception to document, test and keep equal.

The cost is real: the runtime writes and owns the plot code, several times the size of the layer runtime (`WerewolfLayers` is 376 and 385 lines today), and iOS gives up the framework's automatic audio graph. It is not lost: iOS offers the same audio graph to any view that supplies a chart descriptor (`accessibilityChartDescriptor`, iOS 15), which the runtime does (decision 7).

Drawing rules, so the look matches the web tokens:

- All colors come from `WerewolfTokens` through the style value and the palette, never a literal. Series fills use `color-chart-n`; area fills use `color-background-chart-n` with an opaque gradient to the surface, as the web does; grid is `color-border`; the zero line of a signed domain is solid; the inspected point uses its series fill, a 2px `color-border-chart-marker` ring and `shadow-low` (approximated, decision 7 of the 2026-11-08 design). Corners use `radius-inner`; stacked bars round only the outer perimeter; parts and sectors are separated by a 2px gap and carry no outline; lines and bars have no outlines.
- **Patterns are clipped stripes, not shaders**: the mark's path is the clip and the runtime strokes parallel lines at the web's angle and spacing (`6 + 2 * index` spacing, alternating 45 and -45 degrees, a cross line from series 5). This works the same on both canvases, needs no bitmap and carries no shader baseline concern. Dashes use `StrokeStyle.dash` and `dashPathEffect` with the web's dash tables.
- Text on the canvas uses the runtime font resolver, tabular figures (`monospacedDigit()`, `fontFeatureSettings = "tnum"`), and never sits on a series fill.
- The plot is one view with one gesture surface. Marks are not separate views, so a chart of 365 points is one draw call, not 365 views.
- Plot drawing is a function of the model, the style and the inspection state, so it can be snapshot-tested later without a device.

### 3. Forms: which ship, which wait

| Form | v1 | Notes |
| --- | --- | --- |
| `line` | Yes | Smooth monotone, gaps break the line, an isolated point gets a marker, comparison series dashed |
| `area` | Yes | Overlaid and `stack: normal`; soft fill plus line |
| `bar` | Yes | Vertical and horizontal; grouped, stacked, percentage; signed values. `compact` waits |
| `sparkline` | Yes | One series, no axes, grid, legend or inspection by default, 48pt |
| `composition` | Yes | One normalized horizontal bar; values and shares in the legend rows, never on the fill |
| `donut` | Yes | Sectors with 2px gaps; the hole shows the formatted total on the surface; the inspected sector grows 4pt outward |
| single value | Not a Chart form | See below |
| `funnel` | Deferred | Horizontal bars plus per-stage conversion rows. Next in line: it reuses horizontal bar geometry and needs only its own readout rows |
| `uptime` | Deferred | Strips of 8pt-minimum cells with 44pt row targets that scroll sideways; its inspection is two dimensional, which scrubbing does not cover |
| `timeline`, `cohort`, `activity` | Deferred | Range and matrix families with their own two-dimensional inspection and horizontal scrolling. On a phone a record List or a Table is the better answer for cohort |

**Single value.** The web Chart has no single-value form: a headline figure with its change is DataTrend (`value`, `trend`, `change`, `comparison`), a gauge is Progress (`circle` and `semicircle`, already native). Adding a "value" type to native Chart would make native differ from web, so none is added. App dashboards get their single values from **DataTrend, generated natively in this wave** (it needs no drawing; its direction mark needs two glyphs, `arrow-up` and `arrow-down`, with `minus` reused for flat), with a Sparkline beside or under it. This is the first commit of the order of work.

Kept props: `type`, `label`, `description`, `data`, `height`, `legend`, `interactive`, `pending`, `locale`, `labels`, `formatValue`, `xScale` (`category`, `linear`, `time`), `formatX`, `domain`, `axes`, `grid`, `hiddenSeries`, `defaultHiddenSeries`, `onHiddenSeriesChange`, `stack`, `orientation`, `layout`. Deferred with their forms: `range`, `marker`, `columns`, `thresholds`, `weekStartsOn`, `compact`. Web only: `table` (the data view, see decision 7), `className`. Native-only: `haptics` (decision 5).

`type` on native is a closed enum of the six shipped forms (`WerewolfChartType`), so an unshipped form does not compile. `data` is one closed enum, `WerewolfChartData`, with two cases: `rows(_:series:)` for line, area, bar and sparkline, and `parts(_:)` for composition and donut. A mismatch (a donut given rows) is the same invalid state the web reports, not a crash. `series` folds into the rows case because a row's values are keyed by series id.

Locale default: native defaults to the current locale. The web default `en` exists so server and client render the same text, a problem native does not have; the difference is listed in the props panel.

### 4. Frame, layout and size

Top to bottom: readout row, plot, legend, gap `spacing-md`. The plot is full width with a fixed height: `height` defaults to 256pt, sparkline 48pt (the web numbers; the plot height is a visualization dimension, not a control height, and stays in points when text grows). It composes in a ScrollView, a List row's content and a Sheet body, and sets no scrolling of its own.

- **Readout row.** Its height is reserved at all times (one label line plus one value line, from the same text styles), so the plot never moves when a finger lands on it. When idle it shows nothing for a Cartesian chart and the formatted total for composition and donut (the web's donut hole shows the total too). While inspected it shows the row label and, for each visible series, a key, the series name and the formatted value (missing and unobserved use the `labels` text, never zero). Composition and donut show the part's label, amount and share.
- **Axes and grid** follow the web layout: a leading value gutter sized from the longest formatted tick label using the web's per-character estimate (`LABEL_CHARACTER`) scaled by the text scale, a bottom band for x labels, the first and last x label always kept and the middle thinned by the web's `tickIntervals` so labels thin out instead of shrinking under `font-size-xs`. Value labels use compact locale notation (`1.2M`) unless `formatValue` is supplied. Number formatting is `FloatingPointFormatStyle` compact notation on iOS (iOS 16) and `CompactDecimalFormat` from `android.icu` on Android (API 24), so both meet the baseline.
- **Sparkline and compact forms** keep the exact data range with no gutter and no thinning.
- **A fixed number of ticks, a derived domain extended to whole tick steps** and the web's rule "a bar domain must include zero" are the web functions ported, so the same rows give the same gridlines.
- **Pending.** `pending` keeps the data, dims only the plot to `opacity-pending` and reads as busy to assistive technology (an accessibility value of "busy", like Button `loading`). A first load is the app's Skeleton, outside Chart, as on the web.
- **States without a plot.** Empty data, all series hidden, a zero total and invalid data replace the plot with a centered text line in `color-text-secondary` at the plot's height, from `labels` (`empty`, `noSeries`, `zeroTotal`, `invalid`). The legend stays when every series is hidden, so a series can be restored.

### 5. Touch inspection

**Gesture (one rule, shared with List swipe).** A tap pins inspection to the nearest row. A drag that starts horizontal scrubs: the readout follows the finger and snaps to the nearest row. A drag that starts vertical is not claimed: the surrounding scroll view owns it, so scrolling is never blocked. The runtime applies the List addendum's rule: the first movement decides, and a vertical first movement is ignored by the chart. Constants live in one named table, `WerewolfScrub`, with initial values to be tuned in the spike: slop 8pt before a scrub begins, haptic throttle 50ms.

- iOS: a SwiftUI `DragGesture` with a minimum distance and the horizontal-dominance check, plus a tap, attached so the scroll view keeps vertical pans (the List addendum's approach). If the spike shows that this still steals vertical scrolls on iOS 16, the runtime replaces it with a pan recognizer whose `gestureRecognizerShouldBegin` checks horizontal velocity (UIKit, system).
- Android: `detectTapGestures` and `detectHorizontalDragGestures` (foundation), which consume only horizontal movement past the touch slop.

**What snaps to what.** Line, area and sparkline: the nearest row by x, shared across visible series, with every observed series marker drawn on that row, as the web does. Bar: the bar group under the finger (each group is one hit band across the value axis; the gaps dismiss on tap and do not change a scrub). Composition: the part under the finger along the bar. Donut: the sector at the finger's angle around the center; the hole ignores a tap, and a tap outside the plot dismisses. Snapping has no tween, so the marker and readout move in one frame (the web: "keyboard inspection changes immediately").

**The guide rule.** While inspecting a Cartesian chart, a 1pt vertical rule in `color-border-strong` runs from the top of the plot to the baseline at the inspected row. A finger hides the marker under it, and the rule keeps the row visible above the fingertip. It is a touch-only affordance, uses an existing token, and is listed in "Different on iOS and Android".

**Release.** After a drag ends, the readout stays on the last row (pinned), the same state a tap makes, so the value can be read with the finger lifted and the chart behaves as on the web. A second tap on the pinned row, or a tap outside the chart, dismisses it. This is a taste call listed in the open questions.

**Haptics.** One selection tick each time the snapped row or part changes during a scrub, throttled by `WerewolfScrub`, with a native-only `haptics` prop (default true) to turn it off. iOS uses `UISelectionFeedbackGenerator` (system; it follows the system Haptics setting) and Android uses `LocalHapticFeedback` with the baseline-safe `TextHandleMove` type, no dependency. A tap that pins gives no tick. A haptic is new to the system, so it is an open question.

### 6. Legend, series visibility and more than four series

- **Placement and form.** The legend sits under the chart as wrapping rows of items (a key glyph and a label) through a small wrapping layout in the runtime (`Layout` on both platforms, so the app does not depend on an experimental flow layout). Cartesian legends are toggle buttons: pressed adds `overlay-pressed`, the minimum height is `size-target-min` through `werewolfHitArea()`, press scale follows the reduce-motion helper. Composition and donut legends are static list rows with the category, its amount and its share (the web's behavior), and they are the part-to-whole data equivalent for assistive technology.
- **Tap to show or hide.** A tap toggles the series. The palette position stays when a series is hidden (the web rule), hiding every series keeps the legend and shows `labels.noSeries`. State follows the `toggle` pattern: `hiddenSeries` controlled, `defaultHiddenSeries` uncontrolled, `onHiddenSeriesChange`. A hidden item changes shape and color together (a hollow key, label in `color-text-tertiary`) and exposes the not-selected state, so hidden is never color alone.
- **More than four series.** Same rule as the web, because beyond the fourth role the palette's worst-case color-blind distance drops to 4.57, 4.42, 1.45 and 4.72 (DESIGN.md 5.7): marks and keys get patterns and dashes (`seriesDash`, `PatternDefs` tables), the maximum is eight (the palette length; a ninth makes the data invalid, as on the web), and values and labels never sit on a series fill. Direct labels with leaders are deferred, since a 390pt-wide plot has no room for them; the legend is the key, and scrubbing shows the full names in the readout. With four or fewer series, docs keep the web's note: keep the legend or the data equivalent visible.
- **Gray.** `role: other` on a part uses the neutral gray fill and its label, takes no palette position, and no data never uses a series color.

### 7. Accessibility

The plot is decorative geometry; the meaning is exposed as text. The figure has a name (`label`), an optional description, and a summary. A required `label` is enforced by the type system like an `iconOnly` Button's. The web data table has no native twin in v1; its job (every raw value reachable, null kept distinct from zero) is done by the routes below.

| Need | iOS | Android |
| --- | --- | --- |
| Name and summary | One accessibility element for the plot: label is `label`; value is the summary ("Weekly activity, line chart, 3 series, 7 rows"), then the description | `semantics { contentDescription = label; stateDescription = summary or the current readout }` |
| Audio graph | `accessibilityChartDescriptor` with an `AXChartDescriptor`: numeric value axis, category or numeric x axis, one `AXDataSeriesDescriptor` per series (continuous for line and area, not for bars), visible series only. VoiceOver then offers Audio Graph and Describe Chart. Donut and composition give one category series of the shares | Not available on the platform |
| Reading the values | `accessibilityAdjustableAction`: swipe up and down moves the inspected row (first, previous, next, last through the same readout), and the readout text is the spoken value; the plot also shows the readout as it moves, so sighted VoiceOver users see it | `progressBarRangeInfo` with `setProgress` so TalkBack's adjust gestures step through rows, plus `customActions`: Next row, Previous row, First row, Last row, Clear. `stateDescription` carries the readout |
| Part to whole | The legend rows are real text elements (category, amount, share); the plot is hidden from assistive technology | Same |
| Legend | A button per series with the selected trait while the series is visible; its name is the series label | A toggle (`toggleable` with `Role.Switch`) named by the series label, descendants merged |
| Missing and unobserved | `labels.missing` is spoken; null is never read as zero | Same |
| Busy | An accessibility value of busy while `pending` | `stateDescription` busy |
| Close inspection | `.accessibilityAction(.escape)` clears a pinned row | A custom action |

- **Reading order.** Summary, then the readout stepping, then the legend. While stepping, the new row is announced once per step, never per pixel moved: VoiceOver speaks the adjustable value and Android uses a polite live region on the readout.
- **Color is never the only carrier.** Patterns and dashes at five or more series, a key glyph shaped by form (a stroke for lines, a swatch for filled marks), values in the readout and the legend rows, labels on the part-to-whole forms, and the hollow-and-tertiary hidden state. When the system setting Differentiate Without Color is on (iOS `accessibilityDifferentiateWithoutColor`), patterns and dashes apply to every multi-series chart, not only at five. Android has no such system setting, so the theme takes an app-level `differentiateWithoutColor` option, the same pattern the overlay addendum used for Reduce Transparency.
- **No Android audio graph.** TalkBack has no equivalent, so the Android equivalent is row stepping, which reaches every value. A visual and assistive "View data" Sheet holding a List of the rows is the web table's native twin; it composes existing generated components and is deferred (open question 5).
- **Hit areas.** The plot is one large target. Legend items extend to `size-target-min`.

### 8. Motion and reduce motion

Native copies the web: **no drawing animation**. Lines, areas, bars and sectors appear at their final geometry, and a data change swaps the geometry in one frame with no morph. This is the web guideline, so the brief's "chart reveal" does not exist to reduce; if Joey wants one it is a web decision first.

What does move, and its reduce-motion rule (same as the web, as the overlay addendum's answer 2):

| Motion | Duration and easing | Reduce motion |
| --- | --- | --- |
| Readout appearing and clearing | Fade, `durationFast`, `easeEnter` in; `easeExit` out | Switches at once (the web uses `motion-reduce:transition-none` here) |
| Pending dim | `opacity-pending` over `durationMedium`, `easeStandard` | Switches at once |
| Legend item press | Overlay and press scale through `transition-control` values | Scale dropped, overlay stays |
| Marker, guide rule, bar highlight while scrubbing | None: they move in the frame the finger moves | No change |

Under reduce motion nothing else changes, and a drag still follows the finger one to one (direct manipulation). The runtime reads `WerewolfMotion.reduced` and `rememberReduceMotion()`; the generated frame never builds an animation.

### 9. Right to left, dark and light, largest text

- **Right to left.** The x axis mirrors with the layout direction: the first row sits at the leading edge, the value gutter is on the leading side, the legend and readout flow with the direction, and the horizontal scrub reads the sign from the layout direction as List swipe does. The web has no layout-direction handling in Chart (no `dir` or `rtl` in `chart.tsx` or `lib/chart/`), so this is native-ahead; it follows the 2026-11-08 rule "leading and trailing, never left and right". Digits follow the locale. Whether a time axis should mirror is an open question.
- **Dark and light.** The plot reads `WerewolfTokens` from the environment on every draw, so the mode switches with the theme and no image or path cache holds a color. The marker ring is white in both modes (the token), series 1 reaches 3:1 on the page and surface in both, and patterns stay legible on both surfaces. No `dark:` branch exists.
- **Largest text.** Axis, readout and legend text scale with Dynamic Type and font scale (tokens in points and `sp`). The plot height stays fixed in points; the value gutter and the x band grow with the text scale; tick thinning drops labels instead of shrinking them, and text never goes under `font-size-xs`. With the List addendum's `werewolfLargeText` flag (accessibility sizes), the legend becomes one item per row at full width and 44pt minimum, x labels reduce to the first and last, and the readout wraps with no line limit. The sparkline carries no text and does not change.

## Vocabulary: the smallest addition

The rule from the earlier addenda holds. Additions, and what is not added:

1. **One structure kind, `plot`.** A leaf the runtime fills, in the same family as `meter` (which Progress uses for the drawn bar and rings). It names the props that feed it and what it draws:

```json
{ "part": "plot", "kind": "plot", "draws": "plot",
  "type": "type", "data": "data", "height": "height",
  "interactive": "interactive", "pending": "pending", "formatValue": "formatValue" }
```

   `draws` is a closed set of two: `plot` (the chart canvas) and `key` (the legend key glyph). Every prop name must exist and have the right type; a missing prop, an unknown `draws`, or a `type` value the runtime does not draw fails `WW_NATIVE_SPEC`.
2. **One behavior key, `hide`,** with the `toggle` shape for a set of ids: `{ "prop": "hiddenSeries", "default": "defaultHiddenSeries", "event": "onHiddenSeriesChange", "item": "series" }`. Controlled and uncontrolled wiring is generated; the toggling itself is the legend item's press.
3. **`structure` split** into `root` and `item` (the legend item), the List and radio-group shape.
4. **Type table entries** in `mapping/naming.mjs` for the prop types the schema cannot express: `data` to `WerewolfChartData`, `series` to `[WerewolfChartSeries]`, `labels` to `WerewolfChartLabels`, `formatValue`, `formatX`. The spec's `object` type with `tsType` is unchanged.
5. **A `native.deferred.types` completeness check:** the six shipped forms plus the deferred list must equal the spec's `type` enum, so a form cannot be forgotten.
6. **No new binding role, token or behavior beyond `hide`.** `arrow-up` and `arrow-down` join the glyph enum for DataTrend only.
7. **Runtime files** (new, handwritten, seed independent, listed in `runtime()`): `WerewolfChartModel`, `WerewolfChartGeometry`, `WerewolfChartPalette`, `WerewolfPlot`, `WerewolfChartInteraction` (scrub, snap, haptics, `WerewolfScrub`), `WerewolfChartAccessibility`, `WerewolfChartLegend` (layout and key), `WerewolfChartFormat`, each as `.swift` and `.kt`. They import `SwiftUI` and `UIKit` (haptics), and on Android `androidx.compose.ui`, `foundation`, `animation` and `runtime` only. No new dependency and no change to the dependency policy table.

Rejected: a `plot` mini-language in the spec (series, marks, scales). That is the second compiler. The spec never names a mark, a scale or a gesture.

## Interfaces this addendum produces

Names follow the 2026-11-08 naming rules (`Werewolf` prefix, `onX` events, camelCase cases on Swift and PascalCase on Kotlin).

| Piece | iOS | Android |
| --- | --- | --- |
| Component | `WerewolfChart(type:label:data:description:height:legend:interactive:pending:haptics:hiddenSeries:onHiddenSeriesChange:labels:locale:formatValue:xScale:formatX:domain:axes:grid:stack:orientation:layout:)` (plus `defaultHiddenSeries`) | `WerewolfChart(type, label, data, modifier, description, height, legend, interactive, pending, haptics, hiddenSeries, onHiddenSeriesChange, labels, locale, formatValue, xScale, formatX, domain, axes, grid, stack, orientation, layout)` |
| Form | `WerewolfChartType`: `.line`, `.area`, `.bar`, `.sparkline`, `.composition`, `.donut` | `WerewolfChartType.Line` and so on |
| Data | `WerewolfChartData.rows(_:series:)`, `.parts(_:)` | `WerewolfChartData.Rows(rows, series)`, `.Parts(items)` |
| Value types | `WerewolfChartSeries(id:label:comparison:)`, `WerewolfChartRow(id:label:x:values:)` with `values: [String: Double?]`, `WerewolfChartItem(id:label:value:role:)` | same names, `Map<String, Double?>` |
| Enums | `WerewolfChartStack`, `WerewolfChartOrientation`, `WerewolfChartLayout`, `WerewolfChartXScale` | same |
| Labels | `WerewolfChartLabels` (defaults in English) | same |
| Legend item (generated) | `WerewolfChartLegendItem` | `WerewolfChartLegendItem` |
| Runtime | `WerewolfPlot`, `WerewolfChartModel`, `WerewolfChartGeometry`, `WerewolfChartPalette`, `WerewolfChartStyle`, `WerewolfChartKey`, `WerewolfScrub` | same |

Example (final labels follow the generator):

```swift
WerewolfChart(
    type: .line,
    label: "Weekly activity",
    data: .rows(rows, series: [
        WerewolfChartSeries(id: "views", label: "Views"),
        WerewolfChartSeries(id: "visits", label: "Visits"),
    ])
)
```

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| `type` (six forms), `label`, `description`, `data`, `height`, `legend`, `interactive`, `pending`, `labels`, `formatValue`, `formatX`, `xScale`, `domain`, `axes`, `grid`, `hiddenSeries*`, `stack`, `orientation`, `layout` | Kept |
| `locale` | Kept, defaults to the current locale (the web's `en` default is a server and client concern) |
| `funnel`, `timeline`, `cohort`, `uptime`, `activity`, `compact`, `range`, `marker`, `columns`, `thresholds`, `weekStartsOn` | Deferred |
| `table` and the semantic data table | Web only; replaced by the audio graph, stepping and the part-to-whole rows; a data Sheet is deferred |
| Pointer hover, keyboard row navigation, tooltip | Replaced by touch inspection and the readout row; hardware keyboard stepping is deferred |
| Tooltip bounded inside the plot | The readout row above the plot |
| `haptics`, the guide rule, `differentiateWithoutColor` | Native only |

## Testing

The strategy of the 2026-11-08 design holds: nothing here needs Xcode, Gradle, an emulator or the network in `npm test`. Geometry equivalence needs one extra piece, committed vectors.

1. **Spec and vocabulary.** `kind: "plot"` validates (each `draws`, an unknown `draws`, a missing prop, a form the runtime does not draw fail with `WW_NATIVE_SPEC`); `behavior.hide` validates (a non-array prop, a missing event); the `native.deferred.types` completeness check passes and fails on a crafted spec; the type-table entries map.
2. **Goldens and structural lint** for `WerewolfChart` and `WerewolfChartLegendItem`, both platforms, with the usual rules (no hardcoded color, no stray numeric literal, balanced braces, header, no em dash, no `import Charts` and no chart package).
3. **Token binding checks** (the twin of `button.test.tsx`): each token the spec binds appears as its camelCase reference in the `WerewolfChartStyle` and frame code (`colorTextSecondary`, `fontSizeXs`, `colorBorder`, `spacingMd`, `sizeTargetMin` on the legend item), and the reverse. `werewolfHitArea()` appears on the legend item only.
4. **Geometry vectors.** A script writes `packages/core/test/fixtures/chart-geometry.json` from the web functions (ticks, nice domains, linear scales, stacks, monotone control points, bar sizes, sector angles, tick thinning) over a fixed set of inputs, including signed values, constants, nulls and one-point series. A web-side test in `apps/docs` recomputes the vectors and fails when they drift, so a change to `geometry.ts` forces the fixture, and so the native ports, to be revisited. The native consumer fixtures (`packages/cli/consumers/native`) load the same JSON in an XCTest and a JUnit test, run by the **Native** workflow, which is where Swift and Kotlin parity is proven. A skip line is not a pass (AGENTS.md workflow 8).
5. **Constant equivalence** (the `switch-equivalence.test.mjs` pattern): the runtime tables carry `BAR_SHARE`, `BAR_MAX`, `STACK_MAX`, `BAR_GAP`, `MARKER_RADIUS`, `LABEL_CHARACTER` and the dash and pattern tables with the values in `cartesian.ts` and `plot-shared.ts`, the donut gap and growth equal the web's 2 and 4, the readout fade equals `duration-fast` and the pending dim `duration-medium`. The palette list equals `tokens/chart-palette.json` roles in order, and every `colorChartN`, `colorBackgroundChartN` and `colorBorderChartMarker` exists in the generated tokens.
6. **Runtime tests** (`native-runtime.test.mjs` style): the chart runtime files exist for both platforms; public names are present (`WerewolfPlot`, `WerewolfChartPalette`, `WerewolfScrub`, `accessibilityChartDescriptor` on iOS, `progressBarRangeInfo` and `customActions` on Android); no animation modifier is applied to geometry (only to the readout and pending dim) and both read the reduce-motion helper; nothing traps (no `fatalError`, `precondition`, `!!` on data paths); the vertical-first rule and horizontal-only drag detectors are the ones used; haptics go through the two named APIs only; no import of a chart framework or a Compose component library.
7. **Validation parity.** A second vector file lists invalid inputs (duplicate ids, non-finite values, out-of-domain bar, more than eight series, signed stacked area, zero-total percentage) and the expected state class from `model-validation.ts`; both runtimes' model tests and the web test read it.
8. **Determinism and output checks** as for every component.
9. **Manual gate** (by hand on Joey's machine, added to `docs/release.md`'s native checklist): every shipped form in both modes on a device; a Chart inside a ScrollView, a Sheet body and a List row (scrub horizontally, scroll vertically from the chart, no lock-up); scrub on a physical device with haptics on and the system Haptics setting off; VoiceOver (Audio Graph, Describe Chart, adjust stepping, legend toggles, part-to-whole rows) and TalkBack (stepping through `setProgress` and the custom actions, the readout announcement, legend toggles); Differentiate Without Color on; reduce motion on and off; largest Dynamic Type and font scale 2.0 (thinning, wrapped legend, readout); right to left; eight series with patterns; pending, empty, all hidden, zero total and invalid. The 2026-11-08 limit stands: the machine that writes the generator has no toolchain, so none of this is verified by the PR that adds the code.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| The plot runtime is large and is ours to maintain | Slower to evolve than a framework chart | A pure geometry layer separate from drawing; vectors from the web functions; forms land one commit at a time |
| Scrubbing steals vertical scrolls on iOS 16 | A chart in a ScrollView feels sticky | Same rule as List swipe, a spike first on a device, a pan recognizer with a horizontal-velocity check as the fallback |
| Swift and Kotlin ports drift from `geometry.ts` | Different gridlines on web and native | Committed vectors, run by the Native workflow, plus the web-side drift test |
| Android has no audio graph | Weaker non-visual overview than iOS | Row stepping reaches every value; a data Sheet follows; manual TalkBack gate |
| Chart descriptor and adjustable semantics are unproven on a device | Wrong speech or focus | Manual gate before the release that ships it; the spike covers one form first |
| Patterns as clipped stripes cost draw time on dense stacked areas | Frame drops while scrubbing | Patterns apply only at five or more series or Differentiate Without Color; the plot is one canvas; measure in the spike |
| Haptic tick on a dense series buzzes | Annoying or battery cost | Throttle in `WerewolfScrub`, `haptics` opt-out, open question 1 |
| The spec grows toward a plot language | Second compiler | One kind, two `draws` values, one behavior key; the spec never names a mark, scale or gesture |
| Right to left mirrors an axis the web does not | Native and web differ in RTL | Listed in the props panel; open question 3 |

## Open questions for Joey

1. **Haptics.** A selection tick when the snapped row changes during a scrub, throttled, with a `haptics` prop. It is the first haptic in the system, and a design system should say whether it ships haptics at all. *Recommendation:* yes for chart scrubbing only, on by default, throttled, with the opt-out; no other component gets a haptic until its own addendum asks.
2. **What release does.** After a scrub ends the readout stays pinned (the web's tap-pins rule), and a second tap or an outside tap dismisses it. The alternative is the common native pattern where lifting the finger clears the readout. *Recommendation:* pinned, for web parity and so the value can be read with the finger lifted; it is a one-constant change in `WerewolfScrub` if Joey prefers clearing.
3. **Time axes in right to left.** Mirror the whole plot with the layout direction (the first row at the leading edge), or keep time left to right and mirror only the legend and readout. The web does neither today. *Recommendation:* mirror, which follows the 2026-11-08 rule for every other component; confirm with a reader of a right-to-left language before the release that ships it.
4. **Which deferred form comes next.** *Recommendation:* funnel first (horizontal bars plus per-stage conversion rows, almost free once horizontal bar exists), then uptime for operations dashboards. Ask which Pro screens need them, since cohort and activity likely stay web or tablet only.
5. **A native twin of the data table.** A "View data" control that opens a bottom Sheet whose body is a `grouped` List of the rows, composed from generated Sheet and List. It gives sighted users exact values and Android assistive users an at-a-glance view. *Recommendation:* build it right after v1 as an app-level composition with its own short addendum, not as a Chart prop.
6. **Who runs the spike, and on which devices.** Scrub against vertical scroll on iOS 16 and 17 and on API 24 and a current device, the chart descriptor and adjustable stepping with VoiceOver, the TalkBack stepping, and draw time with eight patterned series. *Recommendation:* the spike is the first runtime commit, before any form beyond line, and the results go back to Joey.

Decided here and reversible by Joey at no cost to the spec: the guide rule (touch-only), the idle readout (empty for Cartesian, the total for part-to-whole), the native locale default, and the 8pt scrub slop.

## Suggested order of work

None of this starts before Joey says the addendum is final. Each its own commit: (a) DataTrend native, the single-value answer, with its two glyphs and tests; (b) the Chart vocabulary (`plot` kind, `hide`, `structure` split, type table, deferred-types check) with its tests; (c) the geometry vectors script and the web drift test; (d) the runtime model, geometry and palette on both platforms against the vectors, and the **spike** (scrub in a ScrollView, descriptor and TalkBack semantics, one form); (e) sparkline and line with inspection and the readout; (f) area; (g) bar, vertical then horizontal; (h) composition and donut; (i) the legend and series visibility; (j) the docs page in platform mode, `docs/release.md` gate and the examples. The wave plan line for N2 stays accurate: it needed this addendum first.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-chart-design.md` and an entry in `docs/DECISIONS.md` in this PR. The later work touches `components/chart.spec.json` (`structure`, `behavior.hide`, a `native` block), `components/data-trend.spec.json`, `components/spec.schema.json` (kind `plot`, behavior `hide`, two glyphs), `packages/core/src/native/` (naming table, check, emit, runtime), the geometry vectors script and fixtures, `apps/docs/test` (the drift test), the Chart and DataTrend docs pages and `docs/release.md`.
