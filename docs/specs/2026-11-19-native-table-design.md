# Native Table as a List and Sheet screen: addendum

Date: 2026-11-19. Status: addendum proposed; awaiting Joey's answers; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-19-native-chart-design.md](2026-11-19-native-chart-design.md) (answer 5: "Native data table: Yes, right after v1. A screen composed from Sheet and List, with its own short addendum, not a Chart prop").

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

Instead, every record table on native is a **composed List and Sheet pattern** built from existing shipped components (`native.requires: ["list", "sheet", "empty-state", "button"]`):

| Web Table concept | Native representation |
| --- | --- |
| `Table` of records | `WerewolfList(variant: .cards)` (or `.grouped` inside a `WerewolfSheet`) |
| `TableRow` | `WerewolfListItem` (`min-height: size-target-min`, `chevron: true` when opening a record detail screen or `WerewolfSheet`) |
| Main cell + numeric cell | `title` (record name) + `trailing` (numeric figure formatted with tabular numerals, `monospacedDigit()` / `tnum`) |
| Secondary columns + status | `supporting` (formatted metadata string) + `trailing` or `supporting` `WerewolfBadge`; remaining columns open on a detail `WerewolfSheet` or screen |
| `TableToolbar` + `TableHead onSort` | App toolbar row (`gap: spacing-sm`) with search `WerewolfInput` and a `WerewolfButton(variant: .secondary, size: .sm)` ("Sort") that opens a `WerewolfSheet(size: .sm)` containing a `grouped` `WerewolfList` of sort options (with `selected` + trailing `check`) |
| `TableEmpty` | `WerewolfEmptyState` when filtered or empty |
| `TableSelection` + `TableSelectAll` + `TableRowSelect` | `WerewolfList(selectionMode: true)` with per-row `selected` / `onSelectedChange`, plus an optional header `WerewolfCheckbox(indeterminate: ...)` for Select all |
| `TableSelectionBar` | Sticky surface bar (`color-background-surface`, `color-border`, `radius-container`, `padding-inline: spacing-lg`, `padding-block: spacing-md`, `gap: spacing-md`) visible while `selection.count > 0`, showing `"N selected"` (or up to `max` names + `+N`), `Select all`, app action `Button`s (`sm`) and `Clear selection` |
| `Table pending` | Keeps visible rows on screen, dims the `WerewolfList` container to `opacity-pending` over `duration-medium` (`ease-standard`, instant under `WerewolfMotion.reduced` / `rememberReduceMotion()`), marks busy semantics and announces `pendingLabel` politely |

### 2. Chart "View data" Sheet (Chart addendum answer 5)

To give VoiceOver, TalkBack and visual users the full exact values behind a Chart without cramming a grid onto a phone:

- Beside or under a `WerewolfChart` (outside the chart frame, as an app toolbar action or "View data" secondary button), the app opens a `WerewolfSheet(size: .lg)` titled with the chart's `label`.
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
- If Joey wants a generated wrapper type (`WerewolfTable` / `WerewolfDataSheet`), it composes `list`, `sheet`, `empty-state`, `button` and `checkbox` via `native.requires`. If Joey prefers documenting `table` as a composed screen pattern on `WerewolfList` + `WerewolfSheet` (no new generated Swift/Kotlin view), zero generator changes are needed beyond listing `table` as a composed pattern or `native.requires` screen helper.

## Interfaces this addendum produces

Proposed composed API if Joey selects a generated wrapper (Open question 1):

| Piece | iOS | Android |
| --- | --- | --- |
| Record table (if generated) | `WerewolfTable(label: String, pending: Bool = false, pendingLabel: String = "Loading", isEmpty: Bool = false, selectionMode: Bool = false, empty: () -> Empty, content: () -> Content)` | `@Composable WerewolfTable(label: String, modifier: Modifier = Modifier, pending: Boolean = false, pendingLabel: String = "Loading", isEmpty: Boolean = false, selectionMode: Boolean = false, empty: @Composable () -> Unit, content: @Composable ColumnScope.() -> Unit)` |
| Sort sheet (pattern or helper) | `WerewolfSheet(isPresented: $showSort, title: "Sort by", size: .sm) { WerewolfList(label: "Sort options", variant: .grouped) { ... } }` | `WerewolfSheet(open = showSort, onOpenChange = { showSort = it }, title = "Sort by", size = WerewolfSheetSize.Sm) { WerewolfList(label = "Sort options", variant = WerewolfListVariant.Grouped) { ... } }` |
| Chart data sheet (Open question 2) | `WerewolfSheet(isPresented: $showData, title: chartLabel, size: .lg) { WerewolfList(label: chartLabel, variant: .grouped) { ... } }` | `WerewolfSheet(open = showData, onOpenChange = { showData = it }, title = chartLabel, size = WerewolfSheetSize.Lg) { WerewolfList(label = chartLabel, variant = WerewolfListVariant.Grouped) { ... } }` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| `pending`, `pendingLabel`, `label`, `selected`, `onValueChange` (selection), `max`, `numeric` (tabular trailing figures) | Kept via composed `WerewolfList` + `WerewolfListItem` |
| `sortDirection`, `onSort` | Replaced by a Sort button opening a `WerewolfSheet(size: .sm)` of sort options |
| `TableEmpty` | Replaced by `WerewolfEmptyState` |
| `TableToolbar`, `TableActions`, `TableSelectionBar` | App-composed toolbar row and selection bar above/below the `WerewolfList` |
| `align`, `fit`, `colSpan`, `TableHeader`, `TableHead`, `TableRow`, `TableCell`, `TableFooter`, `TableCaption` | Web grid only (replaced by `WerewolfListItem` layout slots and record detail Sheet) |
| Sticky-column comparison tables (`stickyHeader`, `striped`) | Deferred to a later tablet/grid addendum |

## Testing

1. **Spec / pattern check:** If `WerewolfTable` is generated, validate `native.requires` (`list`, `sheet`, `empty-state`, `button`) and `native.deferred` completeness for web grid parts and props (`align`, `fit`, `colSpan`, `header`, `head`, `row`, `cell`, `footer`).
2. **Goldens and structural lint (if generated):** Verify `pending` dims to `opacityPending` over `durationMedium` with `easeStandard`, respects `WerewolfMotion.reduced` / `rememberReduceMotion()`, sets busy accessibility state, and imports zero new dependencies.
3. **Manual gate:** Verify a record list in both modes with `pending` toggling (scroll position preserved), Sort Sheet selection + focus return, `selectionMode` toggle + sticky selection bar above `werewolfBottomInset`, Dynamic Type 2.0 multi-line wrapping, and a Chart "View data" `WerewolfSheet(size: .lg)` opened from a screen beside a `WerewolfChart`.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Teams still want multi-column comparison matrices (pricing, permissions) on wide iPad/Android tablets | Single record-card rows do not fit dense column comparisons | Explicitly scope this addendum to record lists and Chart data views; add a tablet comparison grid only when a Pro tablet screen needs it |
| Sticky selection bar covers bottom `ListItem` or overlaps `BottomNav` | Last row unreachable or double bottom chrome | Offset sticky selection bar by `werewolfBottomInset` / `LocalWerewolfBottomInset` or replace bottom bar cleanly during active `selectionMode` |
| Very long datasets inside `WerewolfList` (non-lazy stack) | Frame drops over hundreds of rows | Follow List addendum answer 2: page long lists with `Pagination` / "Load more"; defer lazy list until a Pro screen requires it |

## Open questions for Joey

1. **Generated `WerewolfTable` vs composed screen pattern.** Should we generate a thin `WerewolfTable` wrapper in Swift/Kotlin (handling `pending` dim, busy semantics, empty state swap and `WerewolfList` wrapping via `native.requires`), or mark `table` as a composed screen pattern (`WerewolfList` + `WerewolfSheet` + `WerewolfEmptyState`, no separate generated `WerewolfTable` type)? *Recommendation:* generate a thin `WerewolfTable` container (`pending`, `pendingLabel`, `isEmpty`, `selectionMode`, `empty`, `content`) so AI agents find `WerewolfTable` directly when porting web prompts, while keeping rows as `WerewolfListItem`.
2. **Chart "View data" Sheet helper.** Should the Chart data Sheet be a small runtime helper (`WerewolfChartDataSheet` taking `WerewolfChartData` so apps get a one-line button + Sheet) or a documented pattern composing `WerewolfSheet` + `WerewolfList`? *Recommendation:* ship a small `WerewolfChartDataSheet` helper in the Chart runtime (built in the Chart PR right after v1) so missing-value formatting (`labels.missing`) and visible-series filtering stay identical to the plot.
3. **Selection bar placement on phones.** When `selectionMode` is active on a record table, should the action bar (`N selected`, Select all, actions, Clear) sit as a sticky bottom action bar above safe area / `werewolfBottomInset` (DESIGN.md 9.9), or sit inline above the list under the screen header? *Recommendation:* sticky bottom action bar above the safe area (and hiding or temporarily replacing `BottomNav` while rows are selected, matching iOS/Android bulk edit conventions).
4. **Comparison tables.** Confirm deferring horizontal-scrolling column comparison tables (sticky leading column) to a future tablet/grid addendum until a mobile or tablet Pro screen needs one? *Recommendation:* yes, defer until needed.

## Suggested order of work

None of this starts before Joey answers the four questions above. In order: (a) decide `WerewolfTable` wrapper vs pattern and record in `table.spec.json`; (b) if wrapper, add `table.spec.json` `native` block (`requires: ["list", "empty-state"]`), goldens and galleries; (c) pair `WerewolfChartDataSheet` right after Chart v1 (per Chart addendum answer 5); (d) update Table docs page (Platform support, composed mobile example) and `docs/release.md` manual gate.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-table-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/table.spec.json` (or docs-only native guidance), `packages/core/src/native/`, `packages/cli/consumers/native/`, the Table and Chart docs pages and `docs/release.md`.
