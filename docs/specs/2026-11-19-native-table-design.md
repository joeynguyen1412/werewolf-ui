# Native Table as a List and Sheet screen: addendum

Date: 2026-11-19. Status: addendum proposed; Joey answered the four open questions on 2026-11-19 (see [Joey's answers](#joeys-answers-2026-11-19)) and this version follows them; pending review. `WerewolfTable` is built on 2026-11-24 (see docs/DECISIONS.md, "2026-11-24: native Table for SwiftUI and Compose"); `WerewolfChartDataSheet` is not. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-19-native-chart-design.md](2026-11-19-native-chart-design.md) (answer 5: "Native data table: Yes, right after v1. A screen composed from Sheet and List, with its own short addendum, not a Chart prop").

## Why now

`table` is on the small-screen rule (DESIGN.md 9.9 and rule 28): on a phone, a table of records becomes a `List` with `variant="cards"` (name and primary figure on the first line, supporting details and status `Badge` on the second, full record details on a detail screen or `Sheet`), and Chart addendum answer 5 asks for a native data table right after Chart v1 as a `Sheet` and `List` screen with its own short addendum. Fixing the record-list pattern and the Chart data Sheet before generating code prevents anyone from generating a multi-column phone grid.

## Scope

In: how a data table of records maps to `WerewolfList`, `WerewolfSheet`, `WerewolfButton` and `WerewolfEmptyState` on phones; sorting via a sort Sheet; multi-row selection via `WerewolfList(selectionMode: true)`; `pending` dimming and busy semantics; the Chart "View data" Sheet; what stays deferred (comparison grids with a sticky first column).

Out: any implementation; horizontal-scrolling multi-column comparison tables on tablets (`stickyHeader`, `striped`, `colSpan` grid); infinite scroll / lazy list virtualization (deferred in List addendum answer 2). Decisions already made in the 2026-11-08, overlay, List and Chart addenda are not reopened.

## What is true today

- `WerewolfList` and `WerewolfListItem` (`grouped` and `cards` variants, `selectionMode`, `selected`, `onSelectedChange`, `leading`, `title`, `supporting`, `trailing`, `chevron`, `leadingActions`, `trailingActions`) are shipped on `origin/main` at `dc3f449`.
- `WerewolfSheet` (`sm`, `md`, `lg`, `full`), `WerewolfButton`, `WerewolfBadge`, `WerewolfCheckbox` and `WerewolfEmptyState` are shipped on `origin/main` at `dc3f449`.
- `components/table.spec.json` defines 14 props (`align`, `numeric`, `fit`, `sortDirection`, `onSort`, `selected`, `colSpan`, `defaultValue`, `value`, `onValueChange`, `label`, `max`, `pending`, `pendingLabel`), 17 anatomy parts and tokens (`selectionBar`, `empty`, `toolbar`, `actions`, `body` pending transition `duration-medium` + `ease-standard`).
- `DESIGN.md` 9.9 turns a list of records below `md` into `List` `variant="cards"` (minimum height `size-target-min`, two lines: `title` and `trailing`, then `supporting`), and keeps multi-column comparison tables (pricing, permission matrices) for wide grids with a pinned leading column.
- `docs/specs/2026-11-19-native-chart-design.md` (decision 7 and answer 5) specifies that Chart's web `table` prop stays web only and is replaced on phones by a "View data" `Sheet` holding a `List` of the rows.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. No multi-column grid on phones

Do not generate an HTML-like `<table>` grid (`TableHeader`, `TableRow`, `TableHead`, `TableCell`, `TableFooter`) on phones. Multi-column grids squeeze text below readable sizes on a 390pt viewport and violate DESIGN.md 9.9.

Instead, every record table on native uses a **generated `WerewolfTable` wrapper** over `WerewolfList`, `WerewolfSheet`, `WerewolfEmptyState` and `WerewolfButton` (`native.requires: ["list", "sheet", "empty-state", "button"]`, Joey answer 1) so every app gets one consistent layout instead of hand-assembling record rows differently:

| Web Table concept | Native representation |
| --- | --- |
| `Table` of records | `WerewolfTable` wrapping `WerewolfList(variant: .cards)` (or `.grouped` inside a `WerewolfSheet`) |
| `TableRow` | `WerewolfListItem` (`min-height: size-target-min`, `chevron: true` when opening a record detail screen or `WerewolfSheet`) |
| Main cell + numeric cell | `title` (record name) + `trailing` (numeric figure formatted with tabular numerals, `monospacedDigit()` / `tnum`) |
| Secondary columns + status | `supporting` (formatted metadata string) + `trailing` or `supporting` `WerewolfBadge`; remaining columns open on a detail `WerewolfSheet` or screen |
| `TableToolbar` + `TableHead onSort` | App toolbar row (`gap: spacing-sm`) with search `WerewolfInput` and a `WerewolfButton(variant: .secondary, size: .sm)` ("Sort") that opens a `WerewolfSheet(size: .sm)` containing a `grouped` `WerewolfList` of sort options (with `selected` + trailing `check`) |
| `TableEmpty` | `empty` slot inside `WerewolfTable`, filled with `WerewolfEmptyState` when filtered or empty |
| `TableSelection` + `TableSelectAll` + `TableRowSelect` | `WerewolfTable(selectionMode: true)` forwarding `selectionMode` to `WerewolfList` with per-row `selected` / `onSelectedChange`, plus an optional header `WerewolfCheckbox(indeterminate: ...)` for Select all |
| `TableSelectionBar` | Sticky bottom surface bar (`color-background-surface`, `color-border`, `radius-container`, `padding-inline: spacing-lg`, `padding-block: spacing-md`, `gap: spacing-md`, offset above safe area / `werewolfBottomInset`, Joey answer 3) visible while `selection.count > 0`, showing `"N selected"` (or up to `max` names + `+N`), `Select all`, app action `Button`s (`sm`) and `Clear selection` |
| `Table pending` | Keeps visible rows on screen, dims the `WerewolfList` container to `opacity-pending` over `duration-medium` (`ease-standard`, instant under `WerewolfMotion.reduced` / `rememberReduceMotion()`), marks busy semantics and announces `pendingLabel` politely |

### 2. Chart "View data" Sheet (Chart addendum answer 5, Joey answer 2)

To give VoiceOver, TalkBack and visual users the full exact values behind a Chart without cramming a grid onto a phone:

- Beside or under a `WerewolfChart` (outside the chart frame, as an app toolbar action or "View data" secondary button), the app opens `WerewolfChartDataSheet` (shipped in the Chart runtime right after Chart v1), a `WerewolfSheet(size: .lg)` titled with the chart's `label`.
- The sheet body holds a `grouped` `WerewolfList`:
  - **Cartesian charts (`line`, `area`, `bar`):** One `WerewolfListItem` per row (x label in `title`, visible series values formatted with the chart's `formatValue` and `labels.missing` for unobserved cells in `supporting` or `trailing` with tabular digits).
  - **Part-to-whole charts (`composition`, `donut`):** One `WerewolfListItem` per part (`title`: label, `trailing`: formatted amount and share percentage).
- Because the sheet uses `WerewolfList` inside `WerewolfSheet`, it inherits `WerewolfSheet` scrolling, detents (`lg`, up to three quarters of the screen), Dynamic Type 2.0 row wrapping and Back handling with zero new layer or scroll vocabulary.

### 3. Numeric formatting and accessibility

- **Tabular figures:** Any numeric value in `trailing` uses tabular numerals (`monospacedDigit()` on SwiftUI, `fontFeatureSettings = "tnum"` via `WerewolfFont` on Compose), matching `TableCell numeric`. `align` (`start`, `center`, `end`) is absorbed by the `ListItem` leading/title/trailing layout.
- **Loading state (`pending`):** Never swaps the list for a `Spinner` or `Skeleton` after initial load. Dims to `opacity-pending` (`0.6`), preserves scroll position, sets busy semantics (`accessibilityValue("busy")` / `stateDescription = pendingLabel`) and posts a polite status announcement when `pending` turns on.
- **Sort Sheet focus:** Dismissing the sort Sheet after picking a sort option returns accessibility focus to the Sort button trigger (guaranteed by `WerewolfLayerHost` / system `.sheet`).

### 4. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** Pending opacity switches immediately under `WerewolfMotion.reduced` / `rememberReduceMotion()`. `WerewolfListItem` and `WerewolfSheet` follow their own reduce-motion rules.
- **Right to left:** `WerewolfListItem` mirrors leading/trailing order automatically in RTL; the Sort sheet and selection bar follow layout direction.
- **Dark and light:** All colors come from `WerewolfList`, `WerewolfSheet`, `WerewolfEmptyState` and `WerewolfButton` token bindings.
- **Largest text:** At accessibility sizes (`werewolfLargeText` / `rememberLargeText()`), `WerewolfListItem` removes line limits so multi-column supporting summaries never truncate.

## Vocabulary: the smallest addition

- **Zero new `kind`, zero new `behavior`, zero new `glyph` and zero new binding role.**
- `WerewolfTable` composes `list`, `sheet`, `empty-state` and `button` via `native.requires`, while `WerewolfChartDataSheet` is a small runtime helper in the Chart runtime built after Chart v1.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Record table | `WerewolfTable(label: String, pending: Bool = false, pendingLabel: String = "Loading", isEmpty: Bool = false, selectionMode: Bool = false, empty: () -> Empty, content: () -> Content)` | `@Composable WerewolfTable(label: String, modifier: Modifier = Modifier, pending: Boolean = false, pendingLabel: String = "Loading", isEmpty: Boolean = false, selectionMode: Boolean = false, empty: @Composable () -> Unit, content: @Composable ColumnScope.() -> Unit)` |
| Sort sheet (pattern) | `WerewolfSheet(isPresented: $showSort, title: "Sort by", size: .sm) { WerewolfList(label: "Sort options", variant: .grouped) { ... } }` | `WerewolfSheet(open = showSort, onOpenChange = { showSort = it }, title = "Sort by", size = WerewolfSheetSize.Sm) { WerewolfList(label = "Sort options", variant = WerewolfListVariant.Grouped) { ... } }` |
| Chart data sheet | `WerewolfChartDataSheet(isPresented: $showData, title: chartLabel, data: chartData, labels: chartLabels, formatValue: formatValue)` | `@Composable WerewolfChartDataSheet(open: Boolean, onOpenChange: (Boolean) -> Unit, title: String, data: WerewolfChartData, labels: WerewolfChartLabels = ..., formatValue: ((Double) -> String)? = null)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| `pending`, `pendingLabel`, `label`, `selected`, `onValueChange` (selection), `max`, `numeric` (tabular trailing figures) | Kept via `WerewolfTable` + `WerewolfListItem` |
| `sortDirection`, `onSort` | Replaced by a Sort button opening a `WerewolfSheet(size: .sm)` of sort options |
| `TableEmpty` | Replaced by `empty` slot (`WerewolfEmptyState`) |
| `TableToolbar`, `TableActions`, `TableSelectionBar` | App-composed toolbar row and sticky bottom selection bar during `selectionMode` |
| `align`, `fit`, `colSpan`, `TableHeader`, `TableHead`, `TableRow`, `TableCell`, `TableFooter`, `TableCaption` | Web grid only (replaced by `WerewolfListItem` layout slots and record detail Sheet) |
| Sticky-column comparison tables (`stickyHeader`, `striped`) | Deferred to a later tablet/grid addendum |

## Testing

1. **Spec check:** Validate `table.spec.json` `native.requires` (`list`, `sheet`, `empty-state`, `button`) and `native.deferred` completeness for web grid parts and props (`align`, `fit`, `colSpan`, `header`, `head`, `row`, `cell`, `footer`).
2. **Goldens and structural lint:** Verify `WerewolfTable` goldens on both platforms: `pending` dims to `opacityPending` over `durationMedium` with `easeStandard`, respects `WerewolfMotion.reduced` / `rememberReduceMotion()`, sets busy accessibility state, and imports zero Compose component libraries.
3. **Manual gate:** Verify a record list in both modes with `pending` toggling (scroll position preserved), Sort Sheet selection + focus return, `selectionMode` toggle + sticky bottom selection bar above `werewolfBottomInset`, Dynamic Type 2.0 multi-line wrapping, and `WerewolfChartDataSheet(size: .lg)` opened from a screen beside a `WerewolfChart`.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Teams still want multi-column comparison matrices (pricing, permissions) on wide iPad/Android tablets | Single record-card rows do not fit dense column comparisons | Explicitly scope this addendum to record lists and Chart data views; add a tablet comparison grid only when a Pro tablet screen needs it |
| Sticky bottom selection bar covers bottom `ListItem` or overlaps `BottomNav` | Last row unreachable or double bottom chrome | Offset sticky selection bar by `werewolfBottomInset` / `LocalWerewolfBottomInset` or replace bottom bar cleanly during active `selectionMode` |
| Very long datasets inside `WerewolfList` (non-lazy stack) | Frame drops over hundreds of rows | Follow List addendum answer 2: page long lists with `Pagination` / "Load more"; defer lazy list until a Pro screen requires it |

## Joey's answers (2026-11-19)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Generated `WerewolfTable` vs composed pattern | Generate the thin `WerewolfTable` wrapper so apps get consistent record tables instead of assembling different layouts per app. |
| 2 | Chart "View data" Sheet helper | Ship `WerewolfChartDataSheet` right after Chart v1, matching Chart addendum answer 5. |
| 3 | Selection bar placement on phones | Sticky bottom action bar above safe area / `werewolfBottomInset` while `selectionMode` is active. |
| 4 | Comparison tables | Confirmed: defer horizontal-scrolling sticky-column comparison tables to a later tablet/grid addendum. |

## Suggested order of work

In order: (a) add `table.spec.json` `native` block (`requires: ["list", "sheet", "empty-state", "button"]`), `WerewolfTable` goldens and consumer galleries; (b) ship `WerewolfChartDataSheet` in the Chart runtime right after Chart v1 (per Chart addendum answer 5); (c) update Table docs page (Platform support, mobile examples) and `docs/release.md` manual gate.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-table-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/table.spec.json` (or docs-only native guidance), `packages/core/src/native/`, `packages/cli/consumers/native/`, the Table and Chart docs pages and `docs/release.md`.
