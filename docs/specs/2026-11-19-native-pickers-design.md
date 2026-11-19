# Native pickers (Combobox, Calendar, DatePicker, TimePicker): addendum

Date: 2026-11-19. Status: addendum proposed; awaiting Joey's answers; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md).

## Why now

`Select` shipped in wave N1 (`#441`) as a field trigger that opens a bottom `WerewolfSheet` holding a `grouped` `WerewolfList`. Four form pickers share that trigger and Sheet architecture while adding filtering (`Combobox`), a 7-column month grid (`Calendar`), range drafting (`DatePicker`) and dual snapping columns (`TimePicker`). Designing all four together prevents duplicate Sheet presenters, fixes date/time value types across the Swift/Kotlin boundary, and keeps API 24 date math free of third-party dependencies.

## Scope

In: v1 native designs for `Combobox`, `Calendar`, `DatePicker` and `TimePicker`; date-math baseline safety (iOS 16+ and Android minSdk 24); ISO string vs native date value crossing; minimal vocabulary (`calendar` leaf kind, `wheel` or column behavior, `calendar` and `clock` glyphs); tests; what is deferred.

Out: any implementation; `numberOfMonths > 1` side-by-side desktop calendars; inline `Popover` picker presentation on iPad (deferred to `Popover` / tablet follow-up); keyboard typeahead and `name` hidden inputs. Decisions already made in the 2026-11-08, overlay and List addenda are not reopened.

## What is true today

- `WerewolfSelect` (`#441`) uses `native.requires: ["sheet", "list"]`, taking `options: [WerewolfSelectOption]`, required `sheetTitle`, `sheetSize` (`sm` default, `md`, `lg`), `value`, `onValueChange`, `open`, `onOpenChange`, `placeholder`, `leadingIcon`, `invalid` and `disabled`.
- `WerewolfInput`, `WerewolfEmptyState`, `WerewolfSheet`, `WerewolfList` and `WerewolfButton` are all shipped on `origin/main` at `dc3f449`.
- `components/spec.schema.json` has six glyphs (`check`, `minus`, `plus`, `x`, `chevron-end`, `chevron-down`) and no `calendar` or `clock` glyph.
- Android `minSdk 24` predates `java.time` (API 26) unless a project enables core library desugaring. Pure integer Gregorian arithmetic plus `java.util.Calendar` / `java.text.DateFormat` runs on API 24 with zero project configuration assumptions.
- `combobox.spec.json` defines 12 props (`value`, `defaultValue`, `onValueChange`, `open`, `defaultOpen`, `onOpenChange`, `placeholder`, `emptyText` required, `size`, `disabled`, `name`, `invalid`).
- `calendar.spec.json` defines 13 props (`mode: single|range`, `value`, `defaultValue`, `onValueChange`, `disabled`, `minDate`, `maxDate`, `locale`, `weekStartsOn: 0|1`, `numberOfMonths`, `captionLayout`, `rangeStartLabel`, `rangeEndLabel`).
- `date-picker.spec.json` defines 16 props (`Calendar` props plus `placeholder="Pick a date"`, `size`, `modal`).
- `time-picker.spec.json` defines 11 props (`value`, `defaultValue`, `onValueChange`, `minuteStep: 1|5|15|30`, `placeholder="Pick a time"`, `disabled`, `size`, `modal`, `hourLabel="Hours"`, `minuteLabel="Minutes"`, `name`).

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Combobox: Select trigger + Sheet with search Input

- **Presentation:** Reuses `Select`'s trigger (`size: sm|md|lg|xl`, `placeholder`, `invalid`, `disabled`, `chevron-down`, required `sheetTitle`) and opens a bottom `WerewolfSheet` (default `sheetSize: .lg` so the keyboard and filtered list both fit comfortably above `WindowInsets.ime` / iOS keyboard avoidance).
- **Inside the Sheet:** A sticky clearable search `WerewolfInput` at the top (`placeholder` reused as search hint, auto-focused when Sheet opens if desired, keyboard action Search), above a `grouped` `WerewolfList` of `WerewolfSelectOption` rows (selected row uses `color-accent-muted` + trailing `check` glyph). When no options match, `WerewolfEmptyState` renders `emptyText`.
- **Filtering ownership (Open question 2):** Pass `query` and `onQueryChange` alongside `options` so the app owns filtering (supports local search, fuzzy match and async API results uniformly), or let the component filter `options` locally by substring unless `onQueryChange` is supplied.
- **Dependencies:** Composes `sheet`, `list`, `input`, `empty-state` via `native.requires`, adding zero new layers.

### 2. Calendar: spec-styled grid + pure runtime date math

- **Pure date runtime (`WerewolfCalendarMath`):** All Gregorian calendar math (days in month, leap years, weekday offsets for `weekStartsOn` 0 or 1, `minDate` / `maxDate` clamping, range ordering `{ from, to }`, preventing ranges from spanning disabled dates if a predicate is supplied) lives in pure functions tested against committed JSON vectors across platforms. On Android, using integer `(year, month, day)` + `java.util.Calendar` for localized month/weekday labels avoids requiring `java.time` or desugaring on `minSdk 24`.
- **Unified grid vs iOS system `DatePicker` (Open question 3):** SwiftUI's graphical `DatePicker` supports single dates only (no `mode: .range`), ignores `color-accent-muted` range bands, and cannot share `WerewolfCalendarMath` bounds/disabling rules with Android. A custom 7-column grid driven by `WerewolfTokens` (`color-background-page`/`raised`, `color-accent` selected ends, `color-accent-muted` + `color-text-on-muted` range middle, `size-target-min` 44pt/44dp day cells, `chevron-end` navigation buttons) works identically for both `single` and `range` on iOS 16+ and Android API 24+.
- **Scope and deferrals:** Single visible month (`numberOfMonths: 1`, `numberOfMonths > 1` deferred), platform current locale by default (`locale` prop deferred), month/year header with previous/next buttons and optional month/year Sheet selector (`captionLayout` simplified to `label` and `dropdown`), `rangeStartLabel` and `rangeEndLabel` kept for VoiceOver/TalkBack.
- **Accessibility:** Weekday column headers are non-focusable visual labels (or announced via each day's full localized date, e.g. `"Thursday, November 19, 2026, selected, start of range"`). Moving between months posts a polite announcement of the new month and year.

### 3. DatePicker: field trigger presenting Calendar in a Sheet

- **Trigger:** Same raised field trigger as `Select` (`size: sm|md|lg|xl`, `placeholder`, `disabled`, `invalid`, leading `calendar` glyph from `WerewolfIcons`). Displays the localized formatted date (or `"Start - End"` in range mode) using platform formatters (`Date.FormatStyle` on iOS 16, `DateFormat` on Android), or `placeholder` in `color-text-secondary`.
- **Sheet behavior:** Tapping opens `WerewolfSheet(size: .lg)` containing `WerewolfCalendar`.
  - `mode == .single`: picking a day calls `onValueChange` and closes the Sheet, returning focus to the trigger.
  - `mode == .range`: maintains a draft range inside the Sheet (`From ... - To ...`) with a bottom `Done` primary `WerewolfButton` (enabled once complete, or `Clear` secondary button); dismissing via scrim or swipe drops an incomplete start-only draft so `onValueChange` only ever receives a complete range (or clear), matching web semantics.
- **Value type across the boundary (Open question 5):** Use ISO `"YYYY-MM-DD"` strings (and `WerewolfDateRange(from: String, to: String)`) matching the JSON spec (`minDate: string`, `maxDate: string`, `value: string`) so date serialization never faces timezone midnight drift (`UTC` vs local).

### 4. TimePicker: field trigger + dual snapping columns in a Sheet

- **Trigger:** Raised field trigger matching `DatePicker` and `Select` (`size`, `placeholder`, `disabled`, `invalid`, leading `clock` glyph from `WerewolfIcons`).
- **Picker Sheet (Open question 4):** Opens `WerewolfSheet(size: .sm)` titled by `sheetTitle` / `placeholder`, containing two side-by-side snapping scroll columns (`hourLabel`, `minuteLabel` stepping by `minuteStep: 1|5|15|30`) over a `color-accent-muted` centered band with `size-target-min` row height, and a `Done` primary `WerewolfButton`.
- **12h vs 24h:** The visual columns respect the device setting (`DateFormat.is24HourFormat` on Android; system locale template on iOS, adding an AM/PM wheel when 12h), while the emitted `value` / `onValueChange` stays `"HH:mm"` (24-hour string) per `time-picker.spec.json`.

### 5. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** Month transitions inside `Calendar` and snapping column settles jump without horizontal slide animations under `WerewolfMotion.reduced` / `rememberReduceMotion()`. Sheet open/close follows `WerewolfLayerMotion`.
- **Right to left:** Week columns flow from start to end according to layout direction; previous/next month arrows (`chevron-end`) mirror; range start/end rounded caps (`radius-element` on outer corners, square toward the band) flip automatically via `start`/`end` logical corners.
- **Dark and light:** All surfaces, selected solid `color-accent` (`color-text-on-accent`), range band `color-accent-muted` (`color-text-on-muted`) and disabled text read `WerewolfTokens` dynamically.
- **Largest text:** `Calendar` day cells grow past `size-target-min` if text scales up; month/year header wraps cleanly; `DatePicker` and `TimePicker` trigger text truncates cleanly or wraps per field rules while keeping minimum touch height.

## Vocabulary: the smallest addition

1. **Two new glyphs (`calendar`, `clock`):** Added to `components/spec.schema.json` and `WerewolfIcons.swift` / `WerewolfIcons.kt` in a vocabulary commit first (with tests).
2. **One leaf structure kind `calendar` (or `grid`):** Names `mode`, `value`, `defaultValue`, `onValueChange`, `minDate`, `maxDate`, `weekStartsOn`, `rangeStartLabel`, `rangeEndLabel`, filled by the runtime `WerewolfCalendarGrid` (mirrors `plot` in Chart and `meter` in Progress).
3. **One leaf structure kind or behavior `wheel` (for `TimePicker`):** Dual column picker parameterized by `minuteStep`, `hourLabel`, `minuteLabel`, `value`, `onValueChange`.
4. **Type-table entries in `mapping/naming.mjs`:** `WerewolfDateRange` (`from: String, to: String`) and `WerewolfDatePickerValue` (`single(String)` / `range(from: String, to: String)`).
5. **Runtime files:** `WerewolfCalendarMath.swift/.kt`, `WerewolfCalendarGrid.swift/.kt`, `WerewolfTimeColumns.swift/.kt`. Zero third-party dependencies; Compose imports `compose.ui`, `foundation`, `animation`, `runtime` only.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Combobox | `WerewolfCombobox(options: [WerewolfSelectOption], sheetTitle: String, emptyText: String, value: String? = nil, onValueChange: ((String) -> Void)? = nil, query: String? = nil, onQueryChange: ((String) -> Void)? = nil, placeholder: String? = nil, size: WerewolfComboboxSize = .md, sheetSize: WerewolfSheetSize = .lg, invalid: Bool = false, isPresented: Binding<Bool>? = nil)` | `@Composable WerewolfCombobox(options: List<WerewolfSelectOption>, sheetTitle: String, emptyText: String, modifier: Modifier = Modifier, value: String? = null, onValueChange: ((String) -> Unit)? = null, query: String? = null, onQueryChange: ((String) -> Unit)? = null, placeholder: String? = nil, size: WerewolfComboboxSize = WerewolfComboboxSize.Md, sheetSize: WerewolfSheetSize = WerewolfSheetSize.Lg, invalid: Boolean = false, enabled: Boolean = true, open: Boolean? = null, onOpenChange: ((Boolean) -> Unit)? = null)` |
| Calendar | `WerewolfCalendar(mode: WerewolfCalendarMode = .single, value: WerewolfDatePickerValue? = nil, onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil, minDate: String? = nil, maxDate: String? = nil, weekStartsOn: Int? = nil, rangeStartLabel: String = "start of range", rangeEndLabel: String = "end of range")` | `@Composable WerewolfCalendar(modifier: Modifier = Modifier, mode: WerewolfCalendarMode = WerewolfCalendarMode.Single, value: WerewolfDatePickerValue? = null, onValueChange: ((WerewolfDatePickerValue?) -> Unit)? = null, minDate: String? = null, maxDate: String? = null, weekStartsOn: Int? = null, enabled: Boolean = true, rangeStartLabel: String = "start of range", rangeEndLabel: String = "end of range")` |
| DatePicker | `WerewolfDatePicker(sheetTitle: String, mode: WerewolfCalendarMode = .single, value: WerewolfDatePickerValue? = nil, onValueChange: ((WerewolfDatePickerValue?) -> Void)? = nil, minDate: String? = nil, maxDate: String? = nil, placeholder: String = "Pick a date", size: WerewolfDatePickerSize = .md, invalid: Bool = false)` | `@Composable WerewolfDatePicker(sheetTitle: String, modifier: Modifier = Modifier, mode: WerewolfCalendarMode = WerewolfCalendarMode.Single, value: WerewolfDatePickerValue? = null, onValueChange: ((WerewolfDatePickerValue?) -> Unit)? = null, minDate: String? = null, maxDate: String? = null, placeholder: String = "Pick a date", size: WerewolfDatePickerSize = WerewolfDatePickerSize.Md, invalid: Boolean = false, enabled: Boolean = true)` |
| TimePicker | `WerewolfTimePicker(sheetTitle: String, value: String? = nil, onValueChange: ((String) -> Void)? = nil, minuteStep: WerewolfTimePickerMinuteStep = .five, placeholder: String = "Pick a time", size: WerewolfTimePickerSize = .md, hourLabel: String = "Hours", minuteLabel: String = "Minutes", invalid: Bool = false)` | `@Composable WerewolfTimePicker(sheetTitle: String, modifier: Modifier = Modifier, value: String? = null, onValueChange: ((String) -> Unit)? = null, minuteStep: WerewolfTimePickerMinuteStep = WerewolfTimePickerMinuteStep.Five, placeholder: String = "Pick a time", size: WerewolfTimePickerSize = WerewolfTimePickerSize.Md, hourLabel: String = "Hours", minuteLabel: String = "Minutes", invalid: Boolean = false, enabled: Boolean = true)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| Combobox `value`, `onValueChange`, `open`, `defaultOpen`, `onOpenChange`, `placeholder`, `emptyText`, `size`, `disabled`, `invalid` | Kept (presented as a bottom Sheet with search `WerewolfInput` + `WerewolfList`) |
| Combobox `name`, `defaultValue` | Deferred (`name` is web form submission; `defaultValue` matches `Select`) |
| Calendar `mode` (`single`, `range`), `value`, `onValueChange`, `disabled` (boolean), `minDate`, `maxDate`, `weekStartsOn`, `rangeStartLabel`, `rangeEndLabel` | Kept (ISO date strings) |
| Calendar `numberOfMonths > 1`, `locale` (custom object), `captionLayout: dropdown-months\|dropdown-years`, per-day `disabled` callback (v1) | Deferred (single month and platform locale on phones; per-day predicate can be added in v2 runtime) |
| DatePicker `mode`, `value`, `onValueChange`, `minDate`, `maxDate`, `placeholder`, `size`, `disabled`, `rangeStartLabel`, `rangeEndLabel` | Kept (`sheetTitle` added for Sheet accessibility) |
| DatePicker `modal`, `locale`, `numberOfMonths`, `defaultValue` | Deferred (`Sheet` is always modal on phones) |
| TimePicker `value`, `onValueChange`, `minuteStep` (`1`, `5`, `15`, `30`), `placeholder`, `disabled`, `size`, `hourLabel`, `minuteLabel` | Kept (emits `"HH:mm"`, displays platform 12h/24h) |
| TimePicker `modal`, `name`, `defaultValue` | Deferred |

## Testing

1. **Spec and vocabulary.** Validate `calendar` and `clock` glyphs on both `WerewolfIcons` runtimes, `calendar` and `wheel` leaf nodes, `WerewolfDatePickerValue` type mappings and invalid-spec failures (`WW_NATIVE_SPEC`).
2. **Date math vectors.** Generate committed JSON test vectors covering month layouts (`weekStartsOn` 0 vs 1), leap years (2024, 2100), `minDate`/`maxDate` boundary clamping, range ordering/clearing, and `minuteStep` snapping; verify Swift and Kotlin parity tests in the **Native** workflow.
3. **Goldens and structural lint.** Goldens for all four components on both platforms; verify `werewolfHitArea()` on triggers and day cells (`size-target-min`), zero `java.time` usage on Android (preserving `minSdk 24`), and zero Compose component-library imports.
4. **Manual gate.** On devices (iOS 16+, Android API 24+): Combobox keyboard avoidance inside `WerewolfSheet(size: .lg)`, empty state transition, Calendar single + range selection across month boundaries, DatePicker discarding incomplete range on scrim dismiss, TimePicker 12h vs 24h device settings, VoiceOver/TalkBack full-date readings, RTL grid/range caps, Dynamic Type 2.0 and both modes.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| `Combobox` inside `WerewolfSheet` shrinks too much when the soft keyboard opens | Few or zero list rows visible behind keyboard | Default `sheetSize: .lg` (75% height) and verify IME inset resize in manual gate |
| Android `minSdk 24` lacks `java.time` without core library desugaring | Build failure in consumer projects without desugaring | Implement `WerewolfCalendarMath` using pure integer arithmetic + `java.util.Calendar` / `SimpleDateFormat` |
| Two-column `TimePicker` snapping scroll physics feel unpolished on iOS | Differs from native iOS scroll wheel | Ask Joey in Open question 4 whether iOS uses system wheel `DatePicker` or unified snapping columns |

## Open questions for Joey

1. **Combobox search placement.** Should the search `WerewolfInput` sit at the top of the bottom `WerewolfSheet` (`sheetSize: .lg`, matching Select), or should typing happen inline inside the trigger itself? *Recommendation:* search `WerewolfInput` inside the bottom Sheet (`sheetSize: .lg`), avoiding cramped keyboard resizing around inline popovers on phones.
2. **Combobox filtering ownership.** Should `Combobox` require `query` + `onQueryChange` (app filters `options`, works cleanly for async search too) or support automatic case-insensitive substring filtering of `options` out of the box with an optional `onQueryChange` override? *Recommendation:* support built-in substring filtering by default when `onQueryChange` is omitted, and let `onQueryChange` switch it to app/async filtering.
3. **Calendar and DatePicker on iOS.** Should we build our token-styled 7-column `WerewolfCalendarGrid` on both iOS and Android (supporting `mode: .range`, range bands and identical tokens across both platforms), or wrap iOS system graphical `DatePicker` for `single` mode only? *Recommendation:* custom token-styled `WerewolfCalendarGrid` on both platforms so `single` and `range` behave identically and match Werewolf tokens.
4. **TimePicker columns vs iOS system wheel.** Should iOS use SwiftUI's native wheel `DatePicker` inside `WerewolfSheet` (and snapping columns on Android), or unified snapping hour/minute columns on both platforms? *Recommendation:* system wheel `DatePicker` on iOS inside `WerewolfSheet` (respects `minuteInterval` via `UIDatePicker` / standard wheel feel) and snapping columns on Android, OR unified snapping columns if exact token styling wins over wheel inertia.
5. **Date and time value types.** Should generated `Calendar`, `DatePicker` and `TimePicker` use ISO strings (`"2026-11-19"`, `"14:30"`) matching the JSON specs and avoiding timezone drift, or native `Date` / `Calendar` types? *Recommendation:* ISO strings (`"YYYY-MM-DD"`, `"HH:mm"`) matching the specs cleanly across both platforms.

## Suggested order of work

None of this starts before Joey answers the five questions above. In order, each its own commit: (a) vocabulary commit (`calendar` and `clock` glyphs on both `WerewolfIcons`, `calendar` / `wheel` kinds, type-table entries, tests); (b) `Combobox` (builds directly on `Select` + `Input` + `EmptyState`); (c) `WerewolfCalendarMath` vectors + `WerewolfCalendar`; (d) `WerewolfDatePicker`; (e) `WerewolfTimePicker`; (f) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-pickers-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, `components/{combobox,calendar,date-picker,time-picker}.spec.json`, `packages/core/src/native/`, `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
