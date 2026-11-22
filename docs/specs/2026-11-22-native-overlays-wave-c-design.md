# Native overlays wave C implementation contract (Tooltip, Popover, DropdownMenu, ContextMenu): addendum

Date: 2026-11-22. Status: Joey answered all four questions on 2026-11-22 (see [Joey's answers](#joeys-answers-2026-11-22)); this commit lands the schema, `check.mjs` validation, vocabulary tests, and `DECISIONS.md` entry before runtime and component generation. Checked against `origin/main` at `12c59dfc`. Extends [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md), [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), and [docs/specs/2026-11-19-native-anchored-overlays-design.md](2026-11-19-native-anchored-overlays-design.md) (merged in #453, where Joey answered the five architectural questions for these four components).

## Why now

The 2026-11-19 anchored-overlays addendum (#453) settled the platform strategy for `Tooltip`, `Popover`, `DropdownMenu`, and `ContextMenu` (iOS OS primitives vs Android runtime `WerewolfLayerHost`, touch vs pointer hover for `Tooltip`, iPhone sheet adaptation for `Popover`, Android `LongPress` haptic and custom accessibility actions for `ContextMenu`, and v1 menu scope). Before generator and runtime implementation can start, four schema and API contract gaps remain between the current `components/spec.schema.json` / `packages/core/src/native/` generator and those four specs. This addendum summarizes what is already locked in #453 and isolates the exact decisions Joey needs to confirm before coding.

## Scope

In: the spec-to-generator contract for `Tooltip`, `Popover`, `DropdownMenu`, and `ContextMenu` (platform mapping, trigger and gesture behavior, menu item structure, vocabulary additions, public interfaces, tests, and the four remaining open questions).

Out: any generator or runtime code; reopening the five questions Joey already answered on 2026-11-19; `HoverCard` (web only); `Command`; menu v2 features (`Sub`/`SubTrigger`/`SubContent`, `CheckboxItem`, `RadioGroup`/`RadioItem`, `shortcut` badges, `inset` alignment).

## What is true today

- `docs/specs/2026-11-19-native-anchored-overlays-design.md` (#453) is on `origin/main` with Joey's five answers (2026-11-19) and `docs/DECISIONS.md` entry.
- `WerewolfLayers.swift` and `WerewolfLayers.kt` currently implement `WerewolfLayer` (`sheet`, `dialog`), `WerewolfLayerOrder` (`sheet`, `dialog`, `toast`), `WerewolfLayerMotion`, nested hosts inside iOS system `.sheet`, and Android `BackHandler` via `androidx.activity:activity-compose` (already approved for `menu` and `popover` layers).
- `components/spec.schema.json` defines `behavior.present` with `layer: "sheet" | "dialog"` and required `prop` (`open`) and `event` (`onOpenChange`). It also defines `behavior.tip` as `{ when, part, label }` (an info-tip button shape, currently unused by any spec and un-emitted in `packages/core/src/native/mapping/behaviors.mjs`).
- `packages/core/src/native/mapping/naming.mjs` maps structured native prop types through `nativeObjectTypes` (used by `List` swipe actions).
- `tooltip.spec.json`, `popover.spec.json`, `dropdown-menu.spec.json`, and `context-menu.spec.json` have no `structure`, `behavior`, or `native` block yet.

## Decisions (already locked in #453, plus proposed contract)

### 1. Platform mapping and layer host

Locked in #453:

| Component | Layer role | iOS (SwiftUI) | Android (Jetpack Compose) |
| --- | --- | --- | --- |
| `Tooltip` | Non-modal hint (`tooltip`) | `.accessibilityHint(content)` on touch; runtime anchored bubble on pointer hover (iPadOS / mouse) | Merged description / `stateDescription` hint on touch; runtime anchored bubble in `WerewolfLayerHost` on pointer hover |
| `Popover` | Anchored dialog (`popover`) | System `.popover(isPresented:attachmentAnchor:arrowEdge:)` (floating on iPad, compact sheet on iPhone) | Runtime anchored layer in `WerewolfLayerHost` using `IntOffset` anchor bounds, scrim (when `modal`), and `BackHandler` |
| `DropdownMenu` | Action menu (`menu`) | System `Menu` (native placement, gestures, accessibility, OS fidelity) | Runtime menu layer in `WerewolfLayerHost` styled with `dropdown-menu.spec.json` item tokens and `BackHandler` |
| `ContextMenu` | Long-press menu (`menu`) | System `.contextMenu` | Long-press gesture on trigger opening the same runtime menu layer with one throttled `HapticFeedbackType.LongPress` tick |

Layer order in `WerewolfLayerOrder`: content < `popover` / `menu` < `sheet` < `dialog` < `toast` < `tooltip`, inside the active `WerewolfLayerHost` (including the nested host inside an iOS system `.sheet`). On Android and for runtime-drawn iOS hover tooltips, triggers report bounds via `onGloballyPositioned` / `GeometryReader`, flip when space is insufficient, and clamp within `spacing-sm` of safe-area edges with `sideOffset` defaulting to `spacing-xs` (4pt/4dp).

### 2. Trigger and gesture behavior

- **Tooltip:** `content` is narrowed to `String` on native. On touch phones, no visual bubble is shown on long press so long press stays reserved for `ContextMenu`; assistive tech reads the hint on the trigger. When a hardware pointer hovers (iPadOS / Android with mouse), the bubble opens after `delayDuration` (default 200ms) and closes on pointer exit. `TooltipGroup` is deferred.
- **Popover:** Opened by tapping the `trigger` slot. On iOS, `.popover` adapts automatically between iPad floating card and iPhone compact sheet (`DESIGN.md` 9.9). On Android, tapping outside or pressing Back (`BackHandler`) closes the layer and returns focus to the trigger. Motion enters over `durationMedium` with `easeEnter` (fade + 0.95 scale from anchor edge) and exits over `durationFast` with `easeExit` (fade only under reduce motion).
- **ContextMenu:** Trigger wraps the child `content` slot. On Android, `detectTapGestures(onLongPress = ...)` uses `LocalViewConfiguration.current.longPressTimeoutMillis` (web `longPressDelay` deferred to OS timeout) and emits one throttled `HapticFeedbackType.LongPress` tick when `haptics` is `true` (default `true`; opt-out prop per the 2026-11-19 haptics rule). On both platforms, every non-disabled menu item is also registered as a named accessibility custom action directly on the trigger (`.accessibilityAction(named:)` / `semantics { customActions = ... }`) so VoiceOver and TalkBack users never rely on discovering a long press.

### 3. Menu item structure and v1 scope

Menus take structured data (`sections: [WerewolfMenuSection]`) rather than opaque child views so iOS `Menu`/`.contextMenu` and Android custom accessibility actions can both inspect items:

- `WerewolfMenuItem`: `id: String`, `label: String`, `leadingIcon` (optional), `destructive: Bool` (`Boolean`), `disabled: Bool` (`Boolean`), `action: () -> Void` (`onSelect: () -> Unit`).
- `WerewolfMenuSection`: `title: String? = nil`, `items: [WerewolfMenuItem]`, mapping to `groupLabel` (`font-size-xs`, `font-weight-medium`, `color-text-secondary`) and `separator` (`border-width` `color-border`) between sections.
- **v1 scope (locked in #453):** Action items, `destructive`, `disabled`, optional `leadingIcon`, `groupLabel` section titles, and `separator` dividers ship in v1.
- **Deferred to v2:** Submenus (`Sub`, `SubTrigger`, `SubContent`), `CheckboxItem`, `RadioGroup`/`RadioItem`, `shortcut` badges, `inset` alignment, `loop`, `asChild`, `avoidCollisions`, and `collisionPadding`.

### 4. Accessibility, reduce motion, RTL, dark/light, large text

- **Reduce motion:** Anchored runtime layers drop scale and directional offset under `WerewolfMotion.reduced` / `rememberReduceMotion()`, keeping opacity fades over `durationFast` / `durationMedium`.
- **Right to left:** `align: .start` / `.end` and `side: .left` / `.right` resolve against `@Environment(\.layoutDirection)` / `LocalLayoutDirection`.
- **Dark and light:** Surfaces read `WerewolfTokens` dynamically (`color-background-inverse` for `Tooltip`, `color-background-raised` for `Popover` and menus, `color-border`, `color-overlay-hover`).
- **Large text:** Text wraps without hard line caps under `werewolfLargeText` / `rememberLargeText()`; Android menus scroll vertically inside viewport height minus `spacing-sm` top and bottom margins.

## Vocabulary: the smallest addition

1. **Extend `behavior.present.layer`:** Add `"popover"` and `"menu"` to `components/spec.schema.json` and `packages/core/src/native/check.mjs` (alongside `"sheet"` and `"dialog"`). Use `if/then` in `components/spec.schema.json` so `prop` and `event` are required when `layer` is `"sheet"`, `"dialog"`, or `"popover"`, and optional when `layer` is `"menu"` (no separate `menu` behavior key).
2. **Replace `behavior.tip`:** Replace `{ when, part, label }` in `components/spec.schema.json` with `{ content, side, align, disabled, open?, onOpenChange? }` (required: `content`, `side`, `align`, `disabled`) and add `checkTip` in `packages/core/src/native/check.mjs`.
3. **Type-table entries in `packages/core/src/native/mapping/naming.mjs`:** Add `WerewolfMenuSection` / `[WerewolfMenuSection]` (like `WerewolfListAction`) in the runtime/component step; `WerewolfMenuItem.leadingIcon` stays an optional view/composable closure (`@ViewBuilder` / `@Composable () -> Unit`), with the iOS `Menu`/`.contextMenu` `Image`/`Label` constraint documented under "Different on iOS".
4. **No new binding role, token, glyph, or `kind`.** `z-index` and `ring-offset-color` remain `native: skip`.
5. **Runtime files (next step):** Extend `WerewolfLayers.swift` and `WerewolfLayers.kt` with anchor measurement, collision-flipping placement (`WerewolfAnchorPlacement`), `WerewolfLayer.Popover`, `WerewolfLayer.Menu`, `WerewolfLayer.Tooltip`, `WerewolfMenuItem`, `WerewolfMenuSection`, and `WerewolfMenuContent`.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Tooltip | `WerewolfTooltip(_ content: String, side: WerewolfOverlaySide = .top, align: WerewolfOverlayAlign = .center, disabled: Bool = false, content: () -> Content)` | `@Composable WerewolfTooltip(content: String, modifier: Modifier = Modifier, side: WerewolfOverlaySide = WerewolfOverlaySide.Top, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center, disabled: Boolean = false, trigger: @Composable () -> Unit)` |
| Popover | `WerewolfPopover(isPresented: Binding<Bool>, modal: Bool = false, side: WerewolfOverlaySide = .bottom, align: WerewolfOverlayAlign = .center, trigger: () -> Trigger, content: () -> Content)` | `@Composable WerewolfPopover(open: Boolean, onOpenChange: (Boolean) -> Unit, modifier: Modifier = Modifier, modal: Boolean = false, side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center, trigger: @Composable () -> Unit, content: @Composable () -> Unit)` |
| DropdownMenu | `WerewolfDropdownMenu(sections: [WerewolfMenuSection], isPresented: Binding<Bool>? = nil, side: WerewolfOverlaySide = .bottom, align: WerewolfOverlayAlign = .start, trigger: () -> Trigger)` | `@Composable WerewolfDropdownMenu(sections: List<WerewolfMenuSection>, modifier: Modifier = Modifier, open: Boolean? = null, onOpenChange: ((Boolean) -> Unit)? = null, side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Start, trigger: @Composable () -> Unit)` |
| ContextMenu | `WerewolfContextMenu(sections: [WerewolfMenuSection], disabled: Bool = false, content: () -> Content)` | `@Composable WerewolfContextMenu(sections: List<WerewolfMenuSection>, modifier: Modifier = Modifier, disabled: Boolean = false, haptics: Boolean = true, content: @Composable () -> Unit)` |
| Menu data | `WerewolfMenuItem(id:label:destructive:disabled:leadingIcon:action:)`, `WerewolfMenuSection(title:items:)` | `WerewolfMenuItem(id, label, destructive, disabled, leadingIcon, onSelect)`, `WerewolfMenuSection(title, items)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| Tooltip `content`, `side`, `align`, `disabled`, `open`, `defaultOpen`, `onOpenChange` | Kept (`content` narrowed to `String`; `sideOffset` uses `spacing-xs`) |
| Tooltip `delayDuration` | Pointer hover only; touch uses accessibility hint only |
| `TooltipGroup` | Deferred |
| Popover `open`, `defaultOpen`, `onOpenChange`, `modal`, `side`, `align`, `sideOffset` | Kept (`modal: Bool = false` kept in SwiftUI signature as a documented no-op under "Different on iOS"; `PopoverClose` omitted on native since callers close via `isPresented` / `onOpenChange`; `PopoverAnchor` deferred) |
| DropdownMenu / ContextMenu `open`, `defaultOpen`, `onOpenChange`, `modal`, `side`, `align`, `sideOffset`, `destructive`, `disabled`, `leadingIcon` | Kept via `WerewolfMenuSection` / `WerewolfMenuItem` |
| ContextMenu `haptics` | Native only (Android `HapticFeedbackType.LongPress`, default `true`, throttled) |
| Menu submenus, `CheckboxItem`, `RadioGroup`/`RadioItem`, `shortcut`, `inset`, `loop`, `asChild`, `longPressDelay`, `avoidCollisions`, `collisionPadding` | Deferred to v2 |

## Testing

1. **Spec and vocabulary:** Validate `present.layer` (`popover`, `menu`), `behavior.tip` (or `tooltip`), `WerewolfMenuSection` type-table mapping, and `WW_NATIVE_SPEC` failures on invalid specs.
2. **Goldens and structural lint:** Goldens for `WerewolfTooltip`, `WerewolfPopover`, `WerewolfDropdownMenu`, and `WerewolfContextMenu` on both platforms; zero hardcoded colors, zero stray numeric literals, valid `werewolfHitArea()`, zero Compose component-library imports.
3. **Token binding checks:** Verify `colorBackgroundInverse`, `colorTextInverse`, `colorBackgroundRaised`, `colorBorder`, `radiusContainer`, `radiusElement`, `radiusItem`, `shadowMed`, `spacingSm`, `spacingXs`, `colorTextDanger`, `colorOverlayHover`, `sizePanelPopover`, and `sizePanelSm` appear in generated branches.
4. **Runtime tests:** Verify `WerewolfLayerOrder` (`popover`/`menu` < `sheet` < `dialog` < `toast` < `tooltip`); verify Android `BackHandler` closes top `Popover` or `Menu`; verify `ContextMenu` registers custom accessibility actions for non-disabled items and fires `HapticFeedbackType.LongPress` only when `haptics == true`; verify reduce-motion flags drop scale/offset transitions.
5. **Manual gate:** Physical device / simulator checks (iOS 16+, Android API 24+): Popover near edges and inside a Sheet, ContextMenu long-press vs ScrollView/List swipe, Android `haptics` on/off, VoiceOver/TalkBack focus return, Dynamic Type 2.0, and RTL alignment.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| iOS `Menu`, `.contextMenu`, and `.popover` ignore exact Werewolf surface/item tokens | Visual difference between iOS and web/Android | Accepted in #453 for OS fidelity; documented under "Different on iOS" |
| Long press on `ContextMenu` conflicts with parent `ScrollView` / `List` swipe | Accidental menu open during scroll/swipe | Zero-drag slop matching `WerewolfSwipe` and platform `longPressTimeoutMillis` |
| `behavior.tip` schema mismatch (`when`/`part`/`label` vs `Tooltip` `content`/`trigger`) | Generator cannot emit `WerewolfTooltip` cleanly without schema update | Resolved by Open Question 1 before implementation |

## Joey's answers (2026-11-22)

Joey approved all four recommendations with exact contract details:

| # | Question | Answer |
| --- | --- | --- |
| 1 | `behavior.tip` shape for `Tooltip` | Replace `behavior.tip` in `components/spec.schema.json` (do not add a `tooltip` key): `content`, `side`, `align`, `disabled` required, plus optional `open` and `onOpenChange`. |
| 2 | Optional `open` / `onOpenChange` on `DropdownMenu` and `ContextMenu` | Do not add a separate `menu` key. Extend `behavior.present.layer` with `"popover"` and `"menu"`, using `if/then` in `spec.schema.json` so `prop` and `event` are optional for `layer: "menu"` and required for `"sheet"`, `"dialog"`, and `"popover"`. `DropdownMenu` defaults to uncontrolled; `ContextMenu` is uncontrolled-only with optional `onOpenChange`. |
| 3 | `Popover` `modal` on iOS and `PopoverClose` | Keep `modal: Bool = false` on SwiftUI (documented under "Different on iOS" as having no effect on iOS) so both platforms share the same signature. Omit `PopoverClose` on native (callers close via `isPresented` or `onOpenChange`). |
| 4 | `WerewolfMenuItem.leadingIcon` type | Keep the optional `leadingIcon` closure (matching `WerewolfListAction.icon`), and document under "Different on iOS" that SwiftUI `Menu` and `.contextMenu` only display `Image` or `Label` (other views are flattened by the OS). |

## What this commit changes

This commit (a) lands `docs/specs/2026-11-22-native-overlays-wave-c-design.md`, `components/spec.schema.json`, `packages/core/src/native/check.mjs`, `packages/core/src/native/mapping/behaviors.mjs`, `packages/core/test/native-present-vocabulary.test.mjs`, `packages/core/test/native-tip-vocabulary.test.mjs`, and `docs/DECISIONS.md`. Later steps add `WerewolfLayers` runtime anchoring/menus, `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`, docs pages, and `docs/release.md` manual gate items.
