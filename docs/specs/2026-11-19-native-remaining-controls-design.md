# Native remaining controls (Image, Breadcrumb, Pagination, SortableList, Tokenizer): addendum

Date: 2026-11-19. Status: addendum proposed; Joey answered the five open questions on 2026-11-19 (see [Joey's answers](#joeys-answers-2026-11-19)) and this version follows them; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md) and [docs/specs/2026-11-19-native-chart-design.md](2026-11-19-native-chart-design.md).

## Why now

Five Group B controls remain without an addendum (`Image`, `Breadcrumb`, `Pagination`, `SortableList`, `Tokenizer`). Each sits at an explicit platform or policy boundary: Compose has no built-in network image loader without a third-party dependency (`Image`), phones replace breadcrumb trails with navigation bar back actions (`Breadcrumb`), List addendum answer 2 expects paged data (`Pagination`) while infinite scroll and "Load more" compete with numbered pages, List v1 explicitly deferred reorder/edit mode (`SortableList`), and `Tokenizer` needs a baseline-safe wrapping flow layout (`WerewolfFlowLayout`). Closing these five decisions together avoids unapproved runtime primitives and prevents accidental experimental Compose API usage.

## Scope

In: v1 decisions and open questions for `Image`, `Breadcrumb`, `Pagination`, `SortableList` and `Tokenizer`; `WerewolfFlowLayout` baseline safety across Compose BOMs; minimal vocabulary impact; tests; what stays deferred or web only.

Out: any implementation; network image fetching or disk caching libraries; tablet-only multi-pane navigation breadcrumbs; drag-reorder gesture math for `SortableList`. Decisions already made in the 2026-11-08, overlay, List and Chart addenda are not reopened.

## What is true today

- `origin/main` at `dc3f449` generates `WerewolfToken` (with `onRemove` and `removeLabel`), `WerewolfButton`, `WerewolfInput`, `WerewolfList` and `WerewolfAvatarStack` (count + index closure pattern).
- `components/binding-properties.json` marks `filter-blur` as `native: skip`.
- `components/spec.schema.json` includes the `chevron-end` glyph (`WerewolfIcons.chevronEnd`, mirrored in RTL).
- `List` addendum (2026-11-16) explicitly places reorder and edit mode out of v1 scope and relies on paging long data ("Pagination, load more").
- `Chart` addendum (2026-11-19, decision 6) already prefers a small runtime `WerewolfFlowLayout` written on `SwiftUI.Layout` (iOS 16) and `androidx.compose.ui.layout.Layout` (stable since Compose 1.0) instead of Compose `FlowRow` (which required `@ExperimentalLayoutApi` before Compose 1.8) so consumer projects never depend on a specific Compose BOM version.
- `DESIGN.md` 9.9 states that below `md`, `Pagination` keeps `Previous`, `Next` and the range shown.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Image: ratio and placeholder frame around an app-owned image slot

- **No URL loading in generated code:** Compose has no network image loader without adding a third-party dependency, and SwiftUI's `AsyncImage` has no blurred-placeholder fade control or disk caching policy that matches every app. The host app always owns image fetching through its own image view or loader.
- **Native shape:** `WerewolfImage` renders the token-bound frame (`ratio` aspect box, `radius-container` clip, `color-background-gray` placeholder surface behind the slot) around an app-supplied `content` slot, setting `.accessibilityLabel(alt)` (and hiding from assistive technology when `alt` is empty).
- **Web-only props:** `src`, `placeholderSrc` and `filter-blur` stay web only / `native.deferred`. Zero new vocabulary.

### 2. Breadcrumb: closed as web only for now (Joey answer 2)

- **Phone navigation model:** Native phone apps navigate with a stack top bar back button and `BottomNav` (`DESIGN.md` 9.10), not horizontal breadcrumb paths. `Breadcrumb` has a single web prop (`asChild`) and relies on `href` router links.
- **Decision:** Closed as web only for now alongside `Navbar` and `Sidebar`, with no `native` block and no generated code. If a future iPad/tablet Pro screen requires breadcrumbs, it can reopen using the `AvatarStack` count + index closure pattern without adding a "not last" `when` condition to `spec.schema.json`.

### 3. Pagination: compact phone stepper (Joey answer 3)

- **Mobile adaptation:** Multi-number page ribbons with ellipses assume mouse pointer precision and horizontal space; phone pagination keeps `Previous`, `Next` and the current/total range (`DESIGN.md` 9.9), supporting List addendum answer 2.
- **Compact native form:** Generate `WerewolfPagination` as a compact row: `Previous` `Button` (`variant: .secondary`, `size: .sm`, leading mirrored `chevron-end`), centered `"Page X of Y"` label (`font-size-sm`, `font-weight-medium`, `color-text-secondary`, tabular numerals via `monospacedDigit()` / `tnum`, or app-localized `formatLabel`), and `Next` `Button` (`trailingIcon` `chevron-end`), disabling ends cleanly at `page == 1` and `page == pageCount` with `size-target-min` hit areas.
- **Web-only / deferred:** `siblingCount`, multi-page ellipsis buttons, `getHref` and `isActive`. Zero new vocabulary (composes `Button` and `chevron-end`).

### 4. SortableList: deferred to a dedicated List edit-mode addendum (Joey answer 4)

- **Why defer:** Neither SwiftUI (without system `List` `.onMove`, which the List addendum rejected) nor Compose `foundation` provides drag-to-reorder out of the box without a library or a dedicated gesture-and-measurement runtime (measuring sibling slot frames, auto-scrolling when dragging near container edges, elevated drag proxy in `shadow-med`, and live-region move announcements).
- **Accessibility constraint when built:** Dragging a grip handle can never be the only path. Any future native `SortableList` must pair drag reorder with `"Move up"` and `"Move down"` custom accessibility actions (and optional trailing move buttons in edit mode) on every row.
- **Decision:** Keep `sortable-list` deferred until a Pro screen requires native list reordering, then design its dedicated drag-reorder runtime addendum alongside List edit mode.

### 5. Tokenizer: compose field + Token inside `WerewolfFlowLayout` (Joey answer 5)

- **Composition:** Combines the existing `field` box styling (`color-background-raised`, `color-border-strong` or `color-border-danger` when `invalid`, `radius-container`, `shadow-low`, `min-height: size-element-*`, `padding-block: spacing-xs`, `gap: spacing-xs`) with `WerewolfToken` chips (`onRemove` + `removeLabel`, `size-target-min` remove targets) and an inline text input (`placeholder` shown while empty, `disabled` hides remove buttons and locks editing).
- **Wrapping layout (`WerewolfFlowLayout`):** Tokens plus the trailing text input wrap across lines using the shared runtime `WerewolfFlowLayout` (`SwiftUI.Layout` on iOS 16+, `androidx.compose.ui.layout.Layout` on Android) shared with Chart's legend. Using `ui.layout.Layout` avoids Compose `FlowRow`'s `@ExperimentalLayoutApi` dependency across consumer BOMs.
- **Chip commit and removal:** Typing a separator (`,` or keyboard `Done` / `Enter`) appends the trimmed value if non-empty, non-duplicate and below `max`, then clears the text input. On a hardware keyboard, pressing Backspace when the text field is empty removes the last token; on touch keyboards, tapping any `WerewolfToken` remove button removes that chip and preserves text focus.
- **Accessibility:** Container reads the field `label`, current token count and values in order; each `WerewolfToken` exposes `"Remove {value}"` via `removeLabel`; reaching `max` disables adding more while still allowing removal.

### 6. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** `WerewolfTokenizer` chip insertion/removal and `WerewolfPagination` button states skip scale/slide transitions under `WerewolfMotion.reduced` / `rememberReduceMotion()`.
- **Right to left:** `WerewolfFlowLayout` places items from leading to trailing edge according to layout direction; `WerewolfPagination` mirrors `Previous`/`Next` and `chevron-end`.
- **Dark and light:** All surfaces, borders (`color-border-strong`, `color-border-danger`), `color-background-gray` image frames and tokens read `WerewolfTokens` dynamically.
- **Largest text:** `WerewolfFlowLayout` wraps tokens onto more rows as text scales in `pt`/`sp`; `WerewolfPagination` wraps or truncates cleanly without clipping `"Page X of Y"`.

## Vocabulary: the smallest addition

- **`Image`:** Zero new vocabulary (frame + `content` slot).
- **`Breadcrumb`:** Zero new vocabulary (web only for now).
- **`Pagination`:** Zero new vocabulary (compact stepper composes `Button` + `chevron-end` + formatted label).
- **`SortableList`:** Deferred (no vocabulary now).
- **`Tokenizer`:** One shared runtime helper `WerewolfFlowLayout` (also used by Chart legend) and one behavior key `tokenize` (or `chips`: binds `value`, `defaultValue`, `onValueChange`, `max`, `removeLabel`, `placeholder`, `disabled`, `invalid`) plus `[String]` / `List<String>` in `mapping/naming.mjs`. No new `kind`, `glyph` or binding role.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Image (frame) | `WerewolfImage(alt: String, ratio: Double? = nil, content: () -> Content)` | `@Composable WerewolfImage(alt: String, modifier: Modifier = Modifier, ratio: Float? = null, content: @Composable () -> Unit)` |
| Pagination (compact) | `WerewolfPagination(page: Int, pageCount: Int, onPageChange: (Int) -> Void, previousLabel: String = "Previous", nextLabel: String = "Next", pageLabel: ((Int, Int) -> String)? = nil)` | `@Composable WerewolfPagination(page: Int, pageCount: Int, onPageChange: (Int) -> Unit, modifier: Modifier = Modifier, previousLabel: String = "Previous", nextLabel: String = "Next", pageLabel: ((Int, Int) -> String)? = null)` |
| Tokenizer | `WerewolfTokenizer(label: String, value: [String]? = nil, defaultValue: [String] = [], onValueChange: (([String]) -> Void)? = nil, placeholder: String? = nil, size: WerewolfTokenizerSize = .md, max: Int? = nil, invalid: Bool = false, removeLabel: ((String) -> String)? = nil)` | `@Composable WerewolfTokenizer(label: String, modifier: Modifier = Modifier, value: List<String>? = null, defaultValue: List<String> = emptyList(), onValueChange: ((List<String>) -> Unit)? = null, placeholder: String? = null, size: WerewolfTokenizerSize = WerewolfTokenizerSize.Md, max: Int? = nil, invalid: Boolean = false, enabled: Boolean = true, removeLabel: ((String) -> String)? = null)` |

## What each platform keeps and drops

| Component / props | Native |
| --- | --- |
| `Image`: `alt`, `ratio`, `content` slot (`color-background-gray`, `radius-container`) | Kept (`src`, `placeholderSrc`, `filter-blur` deferred / app-owned) |
| `Breadcrumb`: all props | Web only for now (no `native` block) |
| `Pagination`: `page`, `pageCount`, `onPageChange` (compact `"Page X of Y"`) | Kept in compact phone form (`siblingCount`, ellipsis numbers, `getHref`, `isActive` deferred) |
| `SortableList`: all props | Deferred until a List edit-mode / reorder runtime addendum |
| `Tokenizer`: `value`, `defaultValue`, `onValueChange`, `placeholder`, `size`, `max`, `disabled`, `removeLabel`, `invalid` | Kept (`name` hidden form input deferred) |

## Testing

1. **Spec and vocabulary.** Validate `WerewolfImage` `alt` / `ratio` frame bindings (`colorBackgroundGray`, `radiusContainer`), `Tokenizer` `tokenize` behavior and `[String]` / `List<String>` type mappings, and invalid-spec failures (`WW_NATIVE_SPEC`).
2. **Goldens and structural lint.** Goldens for `Image`, compact `Pagination` and `Tokenizer` on both platforms; verify `werewolfHitArea()` on `Token` remove buttons and `Pagination` buttons, zero hardcoded colors, zero `@ExperimentalLayoutApi` opt-ins, and zero Compose component-library imports.
3. **Runtime tests.** Verify `WerewolfFlowLayout` wraps lines at container width and mirrors row order in RTL; verify `Tokenizer` enforces `max`, ignores duplicate/blank chips, and keeps remove button accessible names; verify `Pagination` disables `Previous` at page 1 and `Next` at `pageCount`.
4. **Manual gate.** On devices (iOS 16+, Android API 24+): `Image` ratio stability before and after app image load, `Tokenizer` multi-line wrapping with 10+ chips + soft keyboard comma/Done entry + Dynamic Type 2.0, `Pagination` RTL arrow direction and VoiceOver/TalkBack button names.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| App developers expect `WerewolfImage` to fetch URLs from `src` directly | Confusion when `src` is deferred | Document clearly in `Image` Platform support table and native examples that the app passes its own image view in `content` |
| Inline text input sizing inside `WerewolfFlowLayout` wraps awkwardly at line end | Tiny 1-character width field before wrapping to a new line | Give the trailing input slot a sensible minimum width in `WerewolfFlowLayout` so it moves cleanly to the next row when tight |
| Backspace key interception in Compose `BasicTextField` when field is empty varies across soft IMEs | Backspace may not trigger reliably on every Android soft keyboard | Rely on explicit `WerewolfToken` `removeLabel` buttons for touch and treat empty-Backspace as a hardware-keyboard enhancement |

## Joey's answers (2026-11-19)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Image as frame-only | Confirmed: `WerewolfImage` is a `ratio` + `radius-container` + `color-background-gray` placeholder frame wrapping an app-supplied image slot (`src`, `placeholderSrc` and `filter-blur` deferred / app-owned). |
| 2 | Breadcrumb | Confirmed: closed as web only for now (no `native` block, no generator or runtime code). |
| 3 | Pagination | Confirmed: ship the compact phone form (`Previous`, `"Page X of Y"`, `Next`). |
| 4 | SortableList | Confirmed: defer until a dedicated List edit-mode / drag-reorder addendum. |
| 5 | Tokenizer wrapping layout | Confirmed: share one `WerewolfFlowLayout` (`SwiftUI.Layout` + stable `androidx.compose.ui.layout.Layout`) across Chart legend and `Tokenizer`. |

## Suggested order of work

In order: (a) record `Breadcrumb` web-only closure and `SortableList` deferral in `docs/DECISIONS.md` (done here); (b) `WerewolfImage` (no vocabulary needed); (c) compact `WerewolfPagination`; (d) `WerewolfFlowLayout` runtime + `tokenize` behavior commit + `WerewolfTokenizer`; (e) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-remaining-controls-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, `components/{image,pagination,tokenizer}.spec.json`, `packages/core/src/native/`, `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
