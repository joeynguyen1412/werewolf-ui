# Native pickers (Calendar, DatePicker, TimePicker, Combobox): 2026-11-24 refinement addendum

Date: 2026-11-24. Status: draft addendum proposed for Joey's final sign-off before implementation. Nothing here is built; this branch changes docs only. Checked against `origin/main` at `1fd2ad66`.

Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), and refines [docs/specs/2026-11-19-native-pickers-design.md](2026-11-19-native-pickers-design.md) (PR `#453`, where Joey answered the initial five picker questions on 2026-11-19).

## Why now

`Select` shipped in wave N1 (`#441`), and wave C anchored overlays (`Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`) are landing on `main`. Before generating **Combobox**, **Calendar**, **DatePicker**, and **TimePicker** for SwiftUI and Jetpack Compose, this refinement locks the exact schema vocabulary (`structure` leaf kinds, glyphs, type mappings), resolves minor prop mismatches against `components/*.spec.json`, and confirms the few remaining implementation choices with Joey.

## What is already settled (2026-11-19 addendum)

From [docs/specs/2026-11-19-native-pickers-design.md](2026-11-19-native-pickers-design.md) and `docs/DECISIONS.md` (`2026-11-19`):

1. **Combobox:** Reuses `Select`'s raised field trigger (`size`, `placeholder`, `invalid`, `disabled`, `chevron-down`, required `sheetTitle`) and opens a bottom `WerewolfSheet` (`sheetSize: .lg` default so the soft keyboard and filtered list fit above IME insets). A clearable search `WerewolfInput` sits inside the Sheet above a `grouped` `WerewolfList` of `WerewolfSelectOption` rows and `WerewolfEmptyState` (`emptyText`). Default filtering is case-insensitive substring matching in the runtime, with optional `query` + `onQueryChange` for app-owned or API filtering.
2. **Calendar:** Unified token-driven 7-column `WerewolfCalendarGrid` on both iOS 16+ and Android API 24+ (iOS graphical `DatePicker` supports single dates only and cannot render `color-accent-muted` range bands). Pure integer Gregorian `WerewolfCalendarMath` tested against committed JSON vectors (`java.util.Calendar` / `DateFormat` on Android for `minSdk 24` without `java.time` desugaring). Supports `mode` (`single` | `range`), `minDate`, `maxDate`, `weekStartsOn` (`0` | `1`, platform locale default when unset), `size-target-min` (44pt/44dp) day cells, full localized date accessibility labels with `rangeStartLabel` / `rangeEndLabel`, and polite month-change announcements. `numberOfMonths > 1` is deferred.
3. **DatePicker:** `Select`-like raised field trigger (`size`, `placeholder`, `disabled`, leading `calendar` glyph) presenting `WerewolfCalendar` inside `WerewolfSheet(size: .lg)`. Single mode commits on tap and closes; range mode maintains a draft in the Sheet with `Done` / `Clear` buttons and discards an incomplete start-only draft on scrim/swipe dismiss. Crosses the generated API boundary as ISO `"YYYY-MM-DD"` strings (`WerewolfDateRange(from: String, to: String)` and `WerewolfDatePickerValue`) to prevent timezone midnight drift.
4. **TimePicker:** `Select`-like raised field trigger (`size`, `placeholder`, `disabled`, leading `clock` glyph) presenting `WerewolfSheet(size: .sm)` with `Done`. iOS wraps SwiftUI's native wheel `DatePicker` inside `WerewolfSheet` (inheriting locale, 12h/24h, and `minuteInterval` natively); Android draws dual snapping scroll columns (`hourLabel`, `minuteLabel`, `minuteStep: 1|5|15|30`, `DateFormat.is24HourFormat` adding an AM/PM column when 12h). Emits 24-hour ISO `"HH:mm"` strings.

## Refinements against current specs

Checking `components/{combobox,calendar,date-picker,time-picker}.spec.json` and `components/spec.schema.json` on `origin/main` (`1fd2ad66`) surfaces four concrete alignment items:

1. **Close the vocabulary ambiguity from 2026-11-19:**
   - **Glyphs:** Add `calendar` and `clock` to `components/spec.schema.json` `glyph` enum and `WerewolfIcons.swift` / `WerewolfIcons.kt` (`calendar` / `clock` SF Symbols on iOS; stroked vector paths on Android).
   - **Structure kinds (no generic `grid` loop or new `behavior` key):** Add two leaf `structure` `kind` values in `components/spec.schema.json`:
     - `calendar`: rendered by `WerewolfCalendarGrid`, binding `mode`, `value`, `onValueChange`, `minDate`, `maxDate`, `weekStartsOn`, `rangeStartLabel`, `rangeEndLabel`.
     - `wheel`: rendered by `WerewolfTimeColumns` (Android) / system wheel `DatePicker` (iOS), binding `value`, `onValueChange`, `minuteStep`, `hourLabel`, `minuteLabel`.
     Both mirror `meter` (Progress) and `plot` (Chart) so the generator never becomes a loop/grid compiler.
   - **Type mappings in `packages/core/src/native/mapping/naming.mjs`:** `WerewolfDateRange` (`from: String, to: String`) and `WerewolfDatePickerValue` (`.single(String)` / `.range(from: String, to: String)` on Swift; sealed interface `Single(val date: String)` / `Range(val from: String, val to: String)` on Kotlin).
2. **`invalid` prop on `DatePicker` and `TimePicker`:** Both `date-picker.spec.json` and `time-picker.spec.json` include `"invalid"` in `states` and `tokens.states`, and their `.tsx` implementations style `aria-invalid:border-border-danger`, but neither spec declares `"invalid"` in `props` (unlike `select.spec.json` and `combobox.spec.json`). Declaring `"invalid": { "type": "boolean", "default": false }` aligns all four picker triggers.
3. **`Combobox` `open` / `onOpenChange` and `leadingIcon`:** `combobox.spec.json` declares `open`, `defaultOpen`, and `onOpenChange`. Native keeps `open` / `onOpenChange` (`isPresented: Binding<Bool>?` on SwiftUI) and defers `defaultOpen` (matching `Select`). Optional `leadingIcon` gives `Combobox` trigger parity with `Select`.
4. **Calendar `value` type in `calendar.spec.json`:** `calendar.spec.json` currently types `value` as `"type": "string"` while describing `{ from, to }` in `range` mode (whereas `date-picker.spec.json` uses `"type": "object", "tsType": "Date | DateRange"`). Native codegen maps both `Calendar` and `DatePicker` `value` / `onValueChange` to `WerewolfDatePickerValue?` via the `calendar` leaf mapping.

## Open questions for Joey

Questions 1 through 5 from `2026-11-19-native-pickers-design.md` are already answered and listed above. Only the remaining refinement questions below need sign-off before implementation:

1. **Confirm 2026-11-19 baseline:** Do all five 2026-11-19 answers still stand (search inside `WerewolfSheet(size: .lg)`, default local filtering + optional `query`/`onQueryChange`, unified `WerewolfCalendarGrid` for Calendar and DatePicker, iOS wheel `DatePicker` + Android snapping columns for TimePicker, ISO `"YYYY-MM-DD"` / `"HH:mm"` strings)?
   *Recommendation:* Keep all five locked.
2. **Combobox `leadingIcon` and `sheetSize` default:** `Select` defaults `sheetSize` to `.sm` and supports `leadingIcon`, while Combobox defaults `sheetSize` to `.lg`. Should Combobox also accept optional `leadingIcon` on the trigger?
   *Recommendation:* Keep `sheetSize` default `.lg`; add optional `leadingIcon` for trigger parity with `Select`.
3. **Calendar `captionLayout` in v1:** `2026-11-19` simplifies `captionLayout` to `label` and `dropdown` (month/year Sheet selector). Should v1 ship `label` (previous/next buttons + month/year text) only and defer the month/year jump Sheet to v2, or ship `dropdown` in v1?
   *Recommendation:* Ship `label` (previous/next buttons) in v1 and defer `dropdown` month/year jump Sheets to v2 unless a Pro screen needs far-year jumping immediately.
4. **`invalid` prop on `DatePicker` and `TimePicker`:** Add `invalid: boolean = false` to `date-picker.spec.json` and `time-picker.spec.json` so all four picker triggers expose `invalid` on native (matching their existing `invalid` token bindings)?
   *Recommendation:* Yes, add `invalid` to both specs.
5. **Vocabulary shape (`calendar` and `wheel` leaf `kind`):** Approve adding leaf `kind` values `calendar` and `wheel` (mirroring `meter` and `plot`) plus glyphs `calendar` and `clock` in `spec.schema.json`, with no new `behavior` key or generic `grid` loop vocabulary?
   *Recommendation:* Approve `calendar` and `wheel` leaf `kind` values and `calendar` / `clock` glyphs.

## What this changes in the repository

Only `docs/specs/2026-11-24-native-pickers-design.md` on branch `docs/native-pickers-addendum`. No generator, spec, or runtime code is changed here.
