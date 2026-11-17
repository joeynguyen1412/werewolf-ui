# Native List: addendum

Date: 2026-11-16. Status: Joey answered the seven open questions on 2026-11-16 (see [Joey's answers](#joeys-answers-2026-11-16)); implementation follows the order of work and is pending review. The first draft changed docs only. Checked against `origin/main` at `b20a67c`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md) and [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) (answer 8: "List: its addendum is next, because many Pro screens depend on List"). It is step (g) of that document's order of work.

## Why now

The first native wave builds whole app screens in SwiftUI and Compose. List is its base. A Table never ships on a phone (DESIGN.md rule 28), so a record becomes one row of a `cards` List; settings screens are `grouped` Lists; the actions of a bottom Sheet are a `grouped` List; and Select's options are a List inside a bottom Sheet. List and ListItem shipped on the web in #415 with draft `components/list.spec.json`, which has no `structure.item`, no `behavior` and no `native` block on purpose: the web decision says native generation waits for this addendum and for Joey to approve the look.

## Scope

In: the container, scrolling, the two variants, row heights, states, swipe actions and their other paths, selection mode, accessibility, reduce motion, right to left, public names, tests and the deferred list.

Out: any implementation; a lazy or paged list; section headers and index bars; reorder and delete-by-edit-mode; pull to refresh; Table; the Select component itself (decided in the overlay addendum, only what it needs from List is confirmed here). Decisions already made in the 2026-11-08 and overlay documents are not reopened.

## What is true today

- The web List is a `ul` named by `label`; each row is an `li` holding a link, a button or a plain `div`. `grouped` is one Card box (`color-background-surface`, `color-border`, `radius-container`) with a Separator above every row but the first; `cards` is one Card box per row with `gap-sm`. A row binds `min-height: size-target-min`, `padding-inline: spacing-lg`, `padding-block: spacing-sm`, `gap: spacing-md`; the title is `font-size-sm` medium, the supporting line `font-size-xs` secondary.
- Rows have the states `hover`, `pressed` (`color-overlay-hover` / `-pressed` over the fill), `selected` (`color-accent-muted` fill, `color-text-on-muted` title), `disabled` and `focus-visible`. In selection mode a Checkbox named by the title is the row's mark and a press anywhere toggles it.
- `leadingActions` and `trailingActions` are declared native only (`platforms: ["ios", "android"]`) and ignored on web.
- One spec holds two public components, as `radio-group` and `tabs` do. The generator already handles that shape: `structure.root` is the container with a slot for the items, `structure.item` is the row tree, and the container passes its state to the rows through an environment value (SwiftUI `EnvironmentKey`, Compose `CompositionLocal`) as `WerewolfRadioGroup` does. List follows that pattern; the web spec's single tree (`root` with a `listItem` child) is split into `root` and `item` when the native work starts, with no change to the web classes or the anatomy keys.
- The icon `glyph` list in `components/spec.schema.json` is `check`, `minus`, `plus`. There is no chevron. `binding-properties.json` already has every role List binds (`fill`, `stroke`, `strokeWidth`, `corner`, `minSize`, `inset`, `gap`, `type`, `overlay`, `focusRing`, `motion`).
- Native tokens carry touch sizes: `sizeTargetMin` 44, `sizeElementLg` 44, `lineHeightSm` 20, `lineHeightXs` 16, `spacingSm` 8.

## Decisions

Each names the option picked and why.

### 1. Container: a plain stack that does not scroll

| | SwiftUI | Compose |
| --- | --- | --- |
| Picked | `WerewolfList` is a `VStack` of rows inside the Card box | `WerewolfList` is a `Column` of rows inside the Card box |
| Scrolling | The app's: a `ScrollView`, a Sheet body, a form | The app's: `Modifier.verticalScroll`, a Sheet body |
| Rejected | System `List`, `LazyVStack` | `LazyColumn` |

- **Who owns scrolling: the app.** Pro screens put several blocks in one scroll container (a heading, a List, a Card, another List). A `LazyColumn` cannot sit inside a `verticalScroll` parent (it asks for unbounded height and Compose throws), and a system `List` collapses to zero height inside a `ScrollView`. A plain stack composes anywhere, including the Sheet body that the overlay addendum already makes the scroll container (`sm`, `md`, `lg` hug their content then scroll).
- **Not a system `List`.** It would give `.swipeActions`, list semantics and laziness, but it owns scrolling, draws its own row chrome (separators, insets, backgrounds that need five modifiers each to switch off), and cannot take the `cards` form (a gap between separate boxes) without fighting it. The cost is decision 4 (swipe is ours) and decision 7 (no "item x of y" on iOS).
- **Not lazy in v1.** A lazy stack does not know its rows' height, so dividers, the first and last corners and the Card box would depend on measured content, and `LazyColumn` cannot be used at all (above). Lists on a phone screen hold tens of rows, and long data is paged (Pagination, "load more"). A lazy form is deferred and is open question 2.
- Rows are the app's own content: `ForEach` in SwiftUI, `items.forEach { }` in Compose. The content closure is a `@ViewBuilder` / `@Composable ColumnScope.() -> Unit`. `WerewolfList` never owns data and has no `items` or `data` parameter.
- The list is full width and its height is its content. It sets no `frame(height:)` and no scroll behavior, and stays safe in a `Sheet`.

### 2. `grouped` and `cards`

Both draw from the spec's own bindings (the same tokens as Card, not a composed `WerewolfCard`, because the spec binds them directly and the vocabulary has no composition).

- **`grouped`.** The root draws `colorBackgroundSurface`, a `borderWidth` stroke in `colorBorder`, clipped to `radiusContainer`. A row does not know whether it is first, because the content closure is opaque (SwiftUI before iOS 18 has no public way to read a child's index, and the Compose content is arbitrary). So **every row draws its own divider on its top edge** (`borderWidth` line in `colorBorder`), and the root's own border is drawn **above** the rows (an overlay in SwiftUI, `Modifier.border` after `clip` in Compose). The first row's divider lies exactly under the root's top border, same color and width, so only the others show. The result equals the web's "Separator above every row but the first" without an index. Corners come from the root's clip, so a selected or pressed first row follows the rounded corner.
- **`cards`.** The root draws no fill and stacks rows with `spacing-sm` (`spacingSm`). Each row draws its own fill, border and `radiusContainer`, and its press and selected fills are clipped to it. There is no divider.
- The divider rule assumes `color-border` is opaque. If it carries alpha, the first row's line would darken the top border. A test reads the built token and fails if it does (see Testing); the fallback is a `werewolfListIsFirst` context set by a runtime that counts children, which is deferred until needed.
- Row tree (`structure.item`): leading (`when: leading`), a vertical box with title and supporting (`when: supporting`), a spacer, trailing (`when: trailing`), the chevron (`when: chevron`). `chevron` is a new `glyph` value, `chevron-end`, backed by `WerewolfIcons.chevronEnd` (`chevron.forward` on iOS, which mirrors itself; a drawn path flipped by layout direction on Android). It is the only glyph this addendum adds; the overlay addendum adds `x`.
- Native uses the spec's tokens unchanged: `padding-inline: spacing-lg`, `padding-block: spacing-sm`, `gap: spacing-md`, title `font-size-sm` medium, supporting `font-size-xs`, chevron `color-icon-secondary` at `size-icon-md`.

### 3. Row height

- The row's `min-height` binding is `size-target-min` (44 on touch). It is a `minSize`, so the row is never fixed: `.frame(minHeight: t.sizeTargetMin)` in SwiftUI, `heightIn(min = t.sizeTargetMin)` in Compose, no `frame(height:)` or `height()` anywhere in the file.
- **A two-line row has no second binding.** The task was one line at `size-target-min` and two lines at an `expr`. The arithmetic is `2 * spacing-sm + line-height-sm + line-height-xs` = 16 + 20 + 16 = 52, which is exactly what the padding and the two text lines already produce at the default type size, so a second `min-height` would be a number that repeats the content. Writing it would also need a binding that depends on whether `supporting` is present, which is new vocabulary (bindings are per variant and state, not per slot). The two-line height therefore comes from content, as on the web, and an equivalence test pins the arithmetic: it must stay at least `sizeTargetMin`, and it equals what the layout measures at default type (Testing item 4). If Joey wants equal-height rows with and without a supporting line, that is open question 5.
- **Large text.** Sizes come from tokens in points and `sp`, so text scales with Dynamic Type and font scale 2.0. Because the row has only a minimum, it grows, and the Card box grows with it. Truncation follows the text size: one line with an ellipsis at normal sizes (the web rule), and **no line limit at accessibility sizes**, so a name is never cut when the user asked for large text. The runtime reads one flag, `werewolfLargeText` (SwiftUI `dynamicTypeSize.isAccessibilitySize`; Compose `LocalDensity.current.fontScale >= 1.5`), a sibling of `WerewolfMotion.reduced`. It is a runtime value, not a spec key. Leading and trailing keep their size and do not shrink, so a wide trailing Badge squeezes the title at 2.0; stacking the trailing slot under the title at that size is deferred (open question 6 covers whether to do it now).

### 4. States

| Spec state | iOS | Android |
| --- | --- | --- |
| `default` | none | none |
| `pressed` | A runtime `ButtonStyle` (`WerewolfListRowStyle`) reports `isPressed`; the row layers `colorOverlayPressed` over its fill with `werewolfOverlay`. No press scale: the web row has none | `collectIsPressedAsState` from a `MutableInteractionSource`; the same overlay; `indication = null` so no ripple |
| `hover` | `onHover` on iPad pointer, `colorOverlayHover` | `hoverable`, same |
| `selected` | `colorAccentMuted` fill, title `colorTextOnMuted`. Outside selection mode it also adds the selected trait | same; `selected = true` semantics |
| `disabled` | `@Environment(\.isEnabled)`: disabled colors from the spec (`colorTextDisabled`, `colorIconDisabled`), no press, not focusable | `enabled = false`: same colors, no `clickable`, `disabled()` semantics |
| `focus-visible` | `@FocusState` with a hardware keyboard or Switch Control, via `werewolfFocusRing` | `collectIsFocusedAsState` with `focusable()` |

- The row is pressable only when it has `action` / `onClick` or `selectionMode` is on. A plain row has no `Button`, no `clickable`, no overlay and no focus. Disabled rows never take a press even when they have an action.
- **Hit area on pressable rows only.** A pressable row calls `werewolfHitArea()` (the generated-output check requires it on every interactive root). A plain row does not, as the plain Badge does not. The row is already `sizeTargetMin` tall, so the helper changes nothing visible; it only keeps the rule and the test uniform.
- **Focus ring in `grouped`.** The Card box clips its rows, and a ring drawn outside a row would be cut off. `grouped` rows draw the ring **inside** the row edge (a new runtime parameter, `werewolfFocusRing(..., inside: true)`); `cards` rows draw the normal outside ring. Hardware keyboards on a phone are rare, so the difference is listed in "Different on iOS and Android" and checked by hand.
- Row transitions use the spec's `duration-fast` and `ease-standard` through `motion`, like every pressable.

### 5. Swipe actions

`leadingActions` and `trailingActions` are `[WerewolfListAction]` on both platforms. Each has `label`, `icon`, `tone` (`default` or `danger`) and the action. They map through a **closed type table with two entries** in `mapping/naming.mjs` (the props `leadingActions` and `trailingActions` map to `[WerewolfListAction]` / `List<WerewolfListAction>`); the spec's `object` type with `tsType` stays as it is. No schema change and no behavior key: the runtime owns the gesture.

**SwiftUI.** `.swipeActions` only works on rows of a system `List`, and decision 1 does not use one. The runtime draws the actions itself:

- `werewolfSwipeActions(leading:trailing:)` is a runtime modifier. It lays the action tiles behind the row, on the leading or trailing side, and moves the row with a horizontal `DragGesture` (minimum distance 16pt, ignored when the first movement is vertical, so the parent scroll view keeps its vertical pan). The row follows the finger; on release it settles open or closed.
- Settle rule (one named table, `WerewolfSwipe`): open when the drag passed half of the revealed width or the release speed toward open is at least 500pt/s; otherwise closed. Past the revealed width the row follows at one third. The settle uses `durationMedium` and `easeStandard`.
- **No full-swipe commit** in v1: revealing never performs an action, a tap on a tile does. This avoids an accidental Delete and keeps one rule for touch and assistive technology.
- The gesture does not start in the first 20pt of the screen edge on the leading side, so a navigation back swipe keeps working.

**Compose.** The runtime uses `Modifier.draggable(Orientation.Horizontal)` with an `Animatable<Float>` offset and the same settle rule. It does not use `anchoredDraggable`: that API has been experimental and has changed shape between foundation releases, and the app's own BOM chooses the foundation version, so generated code could break on a BOM bump. `draggable` and `Animatable` have been stable. No Compose component library is imported.

**Shared rules.**

- Tiles are drawn by the runtime from tokens: width `size-target-min + 2 * spacing-md` (68) and as wide as the label needs, full row height, the label in `font-size-xs` under a 16pt icon. Fill is the solid `colorAccent` with `colorTextOnAccent` and `colorIconOnAccent` for `default`, and `colorDanger` with `colorTextOnDanger` and `colorIconOnDanger` for `danger`; pressed uses that solid's own `colorOverlayPressedOnAccent` / `...OnDanger`. These are the existing rules for solids, with no new token. Open question 1 asks Joey to approve the look.
- One row is open at a time. The list context holds the open row's id; opening another, pressing a different row, or a vertical scroll closes it. A press on an open row closes it and does not perform the row's action.
- **Right to left.** The sign of the drag is read from the layout direction (`@Environment(\.layoutDirection)`, `LocalLayoutDirection`). `leadingActions` always sit on the leading edge, so in a right-to-left layout they are revealed by swiping left and are drawn on the right. Tile order mirrors too.
- **Swipe is never the only path.** Four routes reach the same actions:
  1. **Assistive technology.** Each action is a custom action on the row: `.accessibilityAction(named: Text(label)) { action() }` on iOS (VoiceOver rotor "Actions"), and `semantics { customActions = [CustomAccessibilityAction(label) { action(); true }] }` on Android (TalkBack actions menu). Order is leading then trailing, as drawn. These are always present, whether or not the tiles were ever revealed.
  2. **Long press.** A long press on the row (without moving) opens the same tiles, on both platforms. This reaches the actions for people who cannot swipe or use a switch device; it is the single non-assistive fallback the runtime guarantees.
  3. **A screen path.** The guideline (spec `guidelines.dont`) is: a screen that gives rows swipe actions also gives each action another route, such as the row opening a detail screen or a trailing "More" button in the row that opens a bottom Sheet whose body is a `grouped` List of the same actions. The runtime cannot make this for the app, so it is a design rule that the design skill carries and the docs example shows (a row with swipe actions also has a More button that opens the Sheet).
  4. **Hardware keyboard on Android and iPad.** Deferred: a row action key command (open actions, Enter on a tile). Listed in deferred, not promised.
- Tiles are hidden from accessibility while the row is closed (their custom actions carry the same names), and become focusable elements named by `label` while open.

### 6. Selection mode

- `selectionMode` is a List parameter, read by the rows through the list context. Each row has `selected: Bool` and `onSelectedChange: (Bool) -> Void`. State is **controlled and owned by the screen**: it keeps the set of selected ids and passes `selected: selection.contains(id)`, and each row's `onSelectedChange` adds or removes its id. This is the same shape as the web (`selected` and `onSelectedChange` per `ListItem`), so a prompt that works on the web ports. There is no uncontrolled form: a list with no state has nothing to read.
- The visual mark is the generated `WerewolfCheckbox` as a decorative leading part (`.allowsHitTesting(false)` and hidden from accessibility, `clearAndSetSemantics {}` on Android). The **row** owns the press and the semantics, so there is one focus stop, not two, and a press anywhere toggles it. `action` / `onClick` are ignored in this mode, as `href` and `onPress` are on the web. The chevron is hidden.
- The row reuses the representation of the generated Checkbox: iOS `.isToggle` where available (iOS 17) and the selected trait plus an accessibility value otherwise; Android `toggleable(role = Role.Checkbox)`. The label is the title.
- Select all is the screen's job: a `WerewolfCheckbox` with `indeterminate` above the list. A `selection: Binding<Set<ID>>` convenience (like the system List's) is deferred (open question 4).
- Select's options (overlay addendum decision 10) do not use selection mode. They use `selected` outside selection mode, which is the "current row" form (`colorAccentMuted` fill and `colorTextOnMuted` title), plus `trailing` holding `WerewolfIcons.check` on the chosen row, and `action` to pick. The overlay addendum's "`select` behavior as the contract" is satisfied by Select owning `value` and `onValueChange`; **List declares no `select` behavior**, because the behavior needs a `value` prop on the component and List has none. A Select row is `sizeTargetMin` tall, which equals `size-element-lg` on touch (44), so no extra min height is needed.

### 7. Accessibility

| Need | iOS | Android |
| --- | --- | --- |
| List | `.accessibilityElement(children: .contain)` with `.accessibilityLabel(label)` on the root. SwiftUI has no public list container type, so VoiceOver reads a named group and does not say "list, n items" | `semantics { collectionInfo = CollectionInfo(rowCount = -1, columnCount = 1) }` (the row count is unknown without a data parameter) plus the `contentDescription` of `label`. TalkBack announces a list |
| Row | A pressable row is a `Button` with `.accessibilityElement(children: .combine)`; the reading order is title, supporting, trailing, because the leading mark and chevron are `.accessibilityHidden(true)` | `clickable(role = Role.Button)` with `mergeDescendants = true`; leading mark and chevron cleared |
| Plain row | `.accessibilityElement(children: .combine)`, no trait, no focus action | `mergeDescendants = true`, no click |
| Selected (current) | `.isSelected` trait | `selected = true` |
| Selection mode | See decision 6 | `Role.Checkbox`, `toggleable` |
| Disabled | `.disabled` and the not-enabled trait | `disabled()` |
| Actions | Custom actions (decision 5) | Custom actions (decision 5) |

- **Combined label.** A row reads as one element: title, then supporting, then trailing. A Badge or a figure in `trailing` is read as text. Icon-only leading marks must not carry the name; the title does, as on the web.
- **Reading order** is the visual order in a left-to-right layout and mirrored in right to left, because every part is leading or trailing.
- **Known limit, iOS.** No "item 3 of 8". The row index is unknown for the same reason dividers need the overlap trick, and a system `List` would give it. Accepted for v1 (open question 3).
- Keyboard rows in the spec are not generated: a pressable row is a platform button, so Tab, Enter and Space come from the system.

### 8. Reduce motion and right to left

- **Reduce motion**, the same rule as the web and the overlay addendum: movement is dropped, and what is a color change stays. A drag still follows the finger one to one (direct manipulation is not an animation). The settle after release, the long-press open and the close after a tile press jump to the end position with no tween. The pressed and hover overlays and the selected fill still show. Under reduce motion no row, tile or divider scales or slides on its own. The helper is `WerewolfMotion.reduced` on iOS and `rememberReduceMotion()` on Android; the runtime reads it, and the generated row never builds an animation itself.
- **Static container.** The List box, rows and dividers have no enter or exit motion (static containers are exempt, AGENTS.md); an app animates insertion and removal itself, and that animation reads the same reduce-motion flag.
- **Right to left.** `padding-inline`, row order, the mirrored chevron and the swipe direction (decision 5) follow the layout direction. The `chevron-end` glyph points to the end of the reading direction.

## Vocabulary: the smallest addition

The rule from the overlay addendum holds: **the runtime owns gestures, motion and context; the spec describes the visible surface.** Additions:

1. **A spec shape, not a key:** `structure` is split into `root` (a vertical box with an `items` slot) and `item` (the row tree), the `radio-group` form. No new `kind`.
2. **One glyph:** `chevron-end` in the `glyph` enum, and `WerewolfIcons.chevronEnd`, replaceable like the others.
3. **Two type-table entries** for `leadingActions` and `trailingActions` (naming table, not the schema).
4. **No new behavior key, role, kind or token.** `select` and `toggle` are not used; the swipe, the list context and the row style are handwritten runtime.
5. **Runtime files** (handwritten, seed independent, listed in `runtime()`): `WerewolfList.swift` / `WerewolfList.kt` holding the list context (variant, selection mode, open row, large text), `WerewolfListAction`, `WerewolfSwipe` (settle table, drag, tiles, custom actions) and `WerewolfListRowStyle`. They import `SwiftUI` and, on Android, `androidx.compose.ui`, `foundation`, `animation`, `runtime` only.

## Interfaces this addendum produces

Names follow the 2026-11-08 naming rules (`Werewolf` prefix, `onPress` is `action` on SwiftUI and `onClick` on Compose, `disabled` is the environment on SwiftUI and `enabled` on Compose, slots are closures, enum cases are camelCase on Swift and PascalCase on Kotlin).

| Piece | iOS | Android |
| --- | --- | --- |
| Container | `WerewolfList(label: String, variant: WerewolfListVariant = .grouped, selectionMode: Bool = false) { rows }` | `WerewolfList(label: String, modifier: Modifier = Modifier, variant: WerewolfListVariant = WerewolfListVariant.Grouped, selectionMode: Boolean = false, content: @Composable ColumnScope.() -> Unit)` |
| Row | `WerewolfListItem(action: (() -> Void)? = nil, selected: Bool = false, onSelectedChange: ((Bool) -> Void)? = nil, chevron: Bool = false, leadingActions: [WerewolfListAction] = [], trailingActions: [WerewolfListAction] = [], leading: …, supporting: …, trailing: …, title: …)` | `WerewolfListItem(title: @Composable () -> Unit, modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, selected: Boolean = false, onSelectedChange: ((Boolean) -> Unit)? = null, enabled: Boolean = true, chevron: Boolean = false, leadingActions: List<WerewolfListAction> = emptyList(), trailingActions: List<WerewolfListAction> = emptyList(), leading: (@Composable () -> Unit)? = null, supporting: …, trailing: …)` |
| Variant | `WerewolfListVariant`: `.grouped`, `.cards` | `WerewolfListVariant.Grouped`, `.Cards` |
| Swipe action | `WerewolfListAction(label:, tone: WerewolfListActionTone = .default, action:, icon:)` | `WerewolfListAction(label, onClick, tone = WerewolfListActionTone.Default, icon)` |
| Swipe modifier (runtime, used by generated code) | `View.werewolfSwipeActions(leading:trailing:)` | `Modifier.werewolfSwipeActions(leading, trailing)` |
| Settle table | `WerewolfSwipe` | `WerewolfSwipe` |
| Large text flag | `EnvironmentValues.werewolfLargeText` | `rememberLargeText()` |

Example (final labels follow the generator):

```swift
WerewolfList(label: "Customers", variant: .cards) {
    ForEach(customers) { customer in
        WerewolfListItem(
            action: { open(customer) },
            chevron: true,
            trailingActions: [WerewolfListAction(label: "Delete", tone: .danger, action: { delete(customer) }, icon: { Image(systemName: "trash") })],
            supporting: { Text("\(customer.plan), \(customer.mrr) MRR") },
            trailing: { WerewolfBadge(variant: .success) { Text("Active") } },
            title: { Text(customer.name) }
        )
    }
}
```

Generated: `WerewolfList` and `WerewolfListItem`. A web `href` row is a native `action` that navigates; `href` stays web only.

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| `variant`, `label`, `selectionMode` | Kept |
| `leading`, `title`, `supporting`, `trailing`, `chevron`, `selected`, `onSelectedChange`, `disabled` | Kept (`disabled` is `.disabled` / `enabled`) |
| `onPress` | `action` / `onClick` |
| `href` | Web only. The app navigates inside `action` |
| `leadingActions`, `trailingActions` | Native only, runtime-drawn (decision 5) |
| Separator as a component, `Checkbox` as a child of the row | Not composed. Divider drawn by the row, Checkbox is the decorative mark (decisions 2, 6) |

## Deferred

A lazy or paged list; section headers and sticky headers; reorder and edit mode; full-swipe commit; a keyboard command for row actions; `itemCount` and "item x of y" on iOS; `selection: Binding<Set<ID>>`; the trailing slot stacking under the title at accessibility sizes; swipe on a `selectionMode` row (the row is a toggle, so tiles are not shown); a `href` equivalent; hover spread beyond the overlay.

## Testing

The strategy of the 2026-11-08 design holds: nothing needs Xcode, Gradle, an emulator or the network in `npm test`.

1. **Spec and vocabulary.** The split `structure` (`root` with an `items` slot, `item` for the row) passes `WW_NATIVE_SPEC`; every part bound in `tokens` appears in it; `chevron-end` is in the glyph enum and every native icon set has it; the two actions props map through the type table; a list spec with `behavior.select` fails (List has no `value`).
2. **Goldens and structural lint** for `WerewolfList` and `WerewolfListItem`, both platforms, with the usual rules (no hardcoded color, no stray number, balanced braces, header, no em dash, no `frame(height:` or `height(` on a row).
3. **Token binding checks** (the native twin of `button.test.tsx`): `colorBackgroundSurface`, `colorBorder`, `radiusContainer`, `borderWidth` in the `grouped` branch; `spacingSm` as the `cards` gap; `sizeTargetMin` as the row minimum; `spacingLg` inset, `spacingSm` block, `spacingMd` gap; the pressed, hover, selected and disabled references in their branches; no token the spec does not bind.
4. **Equivalence tests against the web:** the row tokens equal the classes of `list.tsx` (the `list.spec.json` binding check already covers web); `2 * spacingSm + lineHeightSm + lineHeightXs` is at least `sizeTargetMin` and equals 52 with the default seed; `color-border` has no alpha in both modes (the divider rule); the swipe constants (half width, 500 per second, one third resistance, 16 minimum distance, 20 edge) are in one table in each runtime and agree between platforms; the settle duration is `durationMedium` and the easing `easeStandard`; right to left flips the sign in both runtimes; under reduce motion no `animation` is applied to the offset and the drag still moves the row.
5. **Runtime tests** (`native-runtime.test.mjs` style): the list runtime files exist for both platforms; public names are present (`WerewolfListAction`, `werewolfSwipeActions`, `WerewolfSwipe`, `werewolfLargeText`, `rememberLargeText`); neither platform's runtime or generated list imports a Compose component library or uses `anchoredDraggable`, a system `List`, `.swipeActions`, `LazyVStack` or `LazyColumn`; the generated row calls `werewolfHitArea()` only on the pressable path; the leading mark in selection mode is hidden from accessibility and does not take hits; every action is registered as a custom action with its `label`; the long press path opens the tiles.
6. **Determinism and output checks** as for every component.
7. **Manual gate** (by hand on Joey's machine, added to `docs/release.md`'s native checklist): both variants in both modes on a device; the largest Dynamic Type and Android font scale 2.0 with a two-line row, a wide trailing Badge and a long title; right to left (rows, chevron, swipe direction, tile order); swipe on a physical device inside a `ScrollView` and a Sheet body (vertical scroll still works, only one row open, the back swipe from the left edge still works on iOS); VoiceOver and TalkBack on a plain row, a pressable row, a selected row, a selection-mode row and a row with actions (custom actions listed and working, long press opens the tiles, reading order, hidden leading mark); reduce motion on and off; the grouped first-row divider overlap with the real border in both modes; keyboard focus ring in `grouped` (inside) and `cards`; a Select sheet and a "More" Sheet that use a List. The 2026-11-08 limit stands: the PR that adds the code has no toolchain, so none of this is verified there.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Swipe is our own gesture, not the system `.swipeActions` | Feels different from system lists; gesture conflicts with a scroll view or the back swipe | Horizontal-dominance rule, 20pt edge guard, one open row; manual gate on a device |
| Divider overlap trick depends on an opaque `color-border` | Double dark line on the first row | A test on the built token; fallback is a child-counting runtime |
| Row index unknown | No "item x of y" on iOS, unknown count on Android | Accepted for v1; named in the deferred list; `itemCount` can be added without breaking the API |
| Focus ring inside rows in `grouped` | Differs from the web ring | Listed in the Platform support table; hardware keyboards on phones are rare |
| Plain stack, no laziness | Slow with hundreds of rows | Page long data; open question 2 |
| `draggable` and `Animatable` assume current foundation behavior | A BOM change could shift gesture timing | Constants in one table, tests on the table, manual gate |
| A wide trailing slot at large text | Title squeezed | Wrapping at accessibility sizes; stacked trailing deferred |

## Joey's answers (2026-11-16)

Joey took every recommendation. The sections below are written to match.

| # | Question | Answer |
| --- | --- | --- |
| 1 | Look of swipe actions | The solid tiles: `colorAccent` for `default`, `colorDanger` for `danger`, text and icon in their `...On...` tokens. Native generation is unblocked. |
| 2 | Long lists | Ship the plain stack, page long data, add a lazy form only when a Pro screen needs it, as its own addendum. |
| 3 | "Item x of y" on iOS | Accepted for v1. An optional `itemCount` and `index` can come later. |
| 4 | Selection helper | No. Per-row `selected` and `onSelectedChange`, the web's shape. |
| 5 | Equal-height rows | No. Heights follow content. |
| 6 | Wide trailing content at the largest text size | Deferred until one Pro screen with a Badge at font scale 2.0 decides it. |
| 7 | Full swipe to commit | Not in v1. Touch and assistive technology share the "tap a tile" rule. |

## Open questions for Joey (answered)

Answered in the table above; the text is kept as the reasoning behind each answer.

1. **The look of swipe actions.** Solid tiles, icon over label: `colorAccent` for `default` and `colorDanger` for `danger`, text and icon in their `...On...` tokens. A quieter option is a raised neutral tile with a danger-colored icon for Delete only. *Recommendation:* the solids, since they match the existing solid rules and need no token. Native generation waits for this answer (decision log 2026-11-16).
2. **Long lists.** v1 is a plain stack, so a list of many hundreds of rows needs paging. *Recommendation:* ship the stack, page long data, and add a lazy form (`LazyVStack` inside the app's scroll view, `LazyColumn` as the app's own screen) only if a Pro screen needs it, as its own addendum because dividers and corners then need row position.
3. **"Item x of y" on iOS.** Not available without a row count, and a system `List` would give it. *Recommendation:* accept it for v1 and add an optional `itemCount` (and `index`) later.
4. **A selection helper.** `selection: Binding<Set<ID>>` would mirror the system List. *Recommendation:* no. Keep per-row `selected` and `onSelectedChange`, the web's shape, so one prompt works on all three platforms.
5. **Equal-height rows.** Whether rows with and without a supporting line should share one height. *Recommendation:* no. Heights follow content (decision 3).
6. **Wide trailing content at the largest text size.** Stack the trailing slot under the title at accessibility sizes now, or defer. *Recommendation:* defer; one Pro screen with a Badge at font scale 2.0 decides it.
7. **Full swipe to commit the first action.** *Recommendation:* not in v1; touch and assistive technology share the "tap a tile" rule.

## Suggested order of work

None of this starts before Joey says the addendum is final and approves the look (question 1). Each its own commit: (a) the `structure` split, `chevron-end` glyph and the type table, with their tests; (b) the list runtime on both platforms (context, row style, swipe, large text) with equivalence tests; (c) generated `WerewolfList` and `WerewolfListItem`, iOS then Android; (d) docs page Platform support, examples and `docs/release.md`; (e) Select consumes it (overlay addendum step h). Pro screens can rely on `WerewolfList` after (c).

## What this changes in the repository

Only `docs/specs/2026-11-16-native-list-design.md` and an entry in `docs/DECISIONS.md` in this PR. The later work touches `components/list.spec.json` (split `structure`, a `native` block, examples), `components/spec.schema.json` (one glyph), `packages/core/src/native/` (naming table, check, emit, runtime), the List docs page and `docs/release.md`.
