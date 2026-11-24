# Native pickers (Calendar, DatePicker, TimePicker, Combobox): 2026-11-24 refinement addendum

Date: 2026-11-24. Status: approved by Joey on 2026-11-24 (see [Joey's answers](#joeys-answers-2026-11-24)). Commit (a) lands this addendum, the schema vocabulary (`calendar` and `wheel` structure kinds; `calendar` and `clock` glyphs), the icon runtimes, vocabulary tests, and the `docs/DECISIONS.md` entry. Generator and component implementations follow in separate commits. Checked against `origin/main` at `1fd2ad66`.

Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), and refines [docs/specs/2026-11-19-native-pickers-design.md](2026-11-19-native-pickers-design.md) (PR `#453`, where Joey answered the initial five picker questions on 2026-11-19).

## Why now

`Select` shipped in wave N1 (`#441`), and wave C anchored overlays (`Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`) are landing on `main`. Before generating **Combobox**, **Calendar**, **DatePicker**, and **TimePicker** for SwiftUI and Jetpack Compose, this refinement locks the exact schema vocabulary (`structure` leaf kinds, glyphs, type mappings), resolves minor prop mismatches against `components/*.spec.json`, and records Joey's final sign-off on the v1 boundaries.

## Locked 2026-11-19 baseline

From [docs/specs/2026-11-19-native-pickers-design.md](2026-11-19-native-pickers-design.md) and `docs/DECISIONS.md` (`2026-11-19`), all five baseline decisions are locked:

1. **Combobox:** Reuses `Select`'s raised field trigger (`size`, `placeholder`, `invalid`, `disabled`, `chevron-down`, required `sheetTitle`, optional `leadingIcon`) and opens a bottom `WerewolfSheet` (`sheetSize: .lg` default so the soft keyboard and filtered list fit above IME insets). A clearable search `WerewolfInput` sits inside the Sheet above a `grouped` `WerewolfList` of `WerewolfSelectOption` rows and `WerewolfEmptyState` (`emptyText`). Default filtering is case-insensitive substring matching in the runtime, with optional `query` + `onQueryChange` for app-owned or API filtering. `open` / `onOpenChange` (`isPresented: Binding<Bool>?` on SwiftUI) are generated; `defaultOpen` and `defaultValue` are deferred to match `Select`.
2. **Calendar:** Unified token-driven 7-column `WerewolfCalendarGrid` on both iOS 16+ and Android API 24+ (iOS graphical `DatePicker` supports single dates only and cannot render `color-accent-muted` range bands). Pure integer Gregorian `WerewolfCalendarMath` tested against committed JSON vectors (`java.util.Calendar` / `DateFormat` on Android for `minSdk 24` without `java.time` desugaring). Supports `mode` (`single` | `range`), `minDate`, `maxDate`, `weekStartsOn` (`0` | `1`, platform locale default when unset), `size-target-min` (44pt/44dp) day cells, full localized date accessibility labels with `rangeStartLabel` / `rangeEndLabel`, and polite month-change announcements. `numberOfMonths > 1` is deferred.
3. **DatePicker:** `Select`-like raised field trigger (`size`, `placeholder`, `disabled`, `invalid`, leading `calendar` glyph) presenting `WerewolfCalendar` inside `WerewolfSheet(size: .lg)`. Single mode commits on tap and closes; range mode maintains a draft in the Sheet with `Done` / `Clear` buttons and discards an incomplete start-only draft on scrim/swipe dismiss. Crosses the generated API boundary as ISO `"YYYY-MM-DD"` strings (`WerewolfDateRange(from: String, to: String)` and `WerewolfDatePickerValue`) to prevent timezone midnight drift.
4. **TimePicker:** `Select`-like raised field trigger (`size`, `placeholder`, `disabled`, `invalid`, leading `clock` glyph) presenting `WerewolfSheet(size: .sm)` with `Done`. iOS wraps SwiftUI's native wheel `DatePicker` inside `WerewolfSheet` (inheriting locale, 12h/24h, and `minuteInterval` natively); Android draws dual snapping scroll columns (`hourLabel`, `minuteLabel`, `minuteStep: 1|5|15|30`, `DateFormat.is24HourFormat` adding an AM/PM column when 12h). Emits 24-hour ISO `"HH:mm"` strings.

## Locked 2026-11-24 refinements

Checking `components/{combobox,calendar,date-picker,time-picker}.spec.json` and `components/spec.schema.json` on `origin/main` (`1fd2ad66`) locked five refinements:

1. **Vocabulary and glyphs:**
   - **Glyphs:** Add `calendar` and `clock` to `components/spec.schema.json` `glyph` enum and `WerewolfIcons.swift` / `WerewolfIcons.kt` (`calendar` / `clock` SF Symbols on iOS; stroked vector paths on Android), in both `packages/core` and `packages/cli/consumers/native`.
   - **Structure kinds (no generic `grid` loop or new `behavior` key):** Add two leaf `structure` `kind` values in `components/spec.schema.json`:
     - `calendar`: rendered by `WerewolfCalendarGrid`, binding `mode`, `value`, `onValueChange`, `minDate`, `maxDate`, `weekStartsOn`, `rangeStartLabel`, `rangeEndLabel`.
     - `wheel`: rendered by `WerewolfTimeColumns` (Android) / system wheel `DatePicker` (iOS), binding `value`, `onValueChange`, `minuteStep`, `hourLabel`, `minuteLabel`.
     Both mirror `meter` (Progress) and `plot` (Chart) so the generator never becomes a loop/grid compiler.
   - **Type mappings in `packages/core/src/native/mapping/naming.mjs`:** `WerewolfDateRange` (`from: String, to: String`) and `WerewolfDatePickerValue` (`.single(String)` / `.range(from: String, to: String)` on Swift; sealed interface `Single(val date: String)` / `Range(val from: String, val to: String)` on Kotlin).
2. **Combobox `leadingIcon` and `sheetSize`:** Keep `sheetSize` default `.lg` (for soft keyboard + list room) and add optional `leadingIcon` on the trigger for parity with `Select`.
3. **`Calendar` and `DatePicker` `captionLayout` in v1:** Ship `label` (previous/next buttons + month/year text) in v1 and defer `dropdown` / `dropdown-months` / `dropdown-years` month/year jump Sheets to v2. Because the web specs default `captionLayout` to `"dropdown"`, both `calendar.spec.json` and `date-picker.spec.json` must explicitly document that on native v1 all `captionLayout` values render as `label` until v2.
4. **`invalid` prop on `DatePicker` and `TimePicker`:** Both `date-picker.spec.json` and `time-picker.spec.json` include `"invalid"` in `states` and `tokens.states`, and their `.tsx` implementations style `aria-invalid:border-border-danger`, but neither spec declared `"invalid"` in `props`. Add `"invalid": { "type": "boolean", "default": false }` to both specs so all four picker triggers expose `invalid` on native (matching `Input`, `Select`, and `Combobox`).
5. **Calendar `value` type:** `calendar.spec.json` types `value` as `"string"` while describing `{ from, to }` in `range` mode (whereas `date-picker.spec.json` uses `"type": "object", "tsType": "Date | DateRange"`). Native codegen maps both `Calendar` and `DatePicker` `value` / `onValueChange` to `WerewolfDatePickerValue?` via the `calendar` leaf mapping.

## Joey's answers (2026-11-24)

| # | Question | Answer |
| --- | --- | --- |
| 1 | 2026-11-19 baseline | Approved: keep all five 2026-11-19 answers locked. |
| 2 | Combobox `leadingIcon` & `sheetSize` | Approved: keep `sheetSize: .lg` default and add optional `leadingIcon` on the trigger. |
| 3 | Calendar & DatePicker `captionLayout` v1 | Approved: ship `label` in v1 and defer `dropdown` / `dropdown-months` / `dropdown-years` to v2; both specs must document that all `captionLayout` values render as `label` on native v1. |
| 4 | `invalid` prop on `DatePicker` and `TimePicker` | Approved: add `invalid: boolean = false` to both specs. |
| 5 | Vocabulary shape | Approved: add leaf `structure` `kind` values `calendar` and `wheel` plus `calendar` and `clock` glyphs in `spec.schema.json` and `WerewolfIcons`. |

## What this changes in the repository

Commit (a) updates:
- `docs/specs/2026-11-24-native-pickers-design.md` (this addendum)
- `components/spec.schema.json` (`calendar`, `wheel` in `structureNode.properties.kind.enum`; `calendar`, `clock` in `structureNode.properties.glyph.enum`)
- `packages/core/src/native/runtime/{ios,android}/WerewolfIcons.{swift,kt}` and their consumer copies in `packages/cli/consumers/native/`
- `packages/core/test/native-pickers-vocabulary.test.mjs` and existing glyph-enum assertions in `packages/core/test/`
- `docs/DECISIONS.md`
