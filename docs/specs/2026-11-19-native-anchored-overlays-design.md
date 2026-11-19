# Native anchored overlays and menus (Tooltip, Popover, DropdownMenu, ContextMenu): addendum

Date: 2026-11-19. Status: addendum proposed; awaiting Joey's answers; pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `dc3f449`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md) ("Dependency policy", "Motion", "Risks"), [docs/specs/2026-11-16-native-overlays-design.md](2026-11-16-native-overlays-design.md) and [docs/specs/2026-11-16-native-list-design.md](2026-11-16-native-list-design.md), and finishes wave C of [docs/plans/2026-11-08-native-codegen-plan.md](../plans/2026-11-08-native-codegen-plan.md) for the anchored floating surfaces.

## Why now

The first overlay addendum covered modal full-width or centered surfaces (`Sheet`, `AlertDialog`, `Dialog`, `Toast`) and explicitly left anchored overlays (`Tooltip`, `Popover`, `DropdownMenu`, plus `ContextMenu`) out of scope. Native screens that use icon-only toolbar actions, filter popovers and overflow or long-press action menus need these four surfaces, and they share anchoring, collision flipping, dismiss rules and `WerewolfLayerHost` layering. Fixing the line between OS primitives, runtime anchoring and generated specs up front prevents each component from inventing its own overlay host.

## Scope

In: how `Tooltip`, `Popover`, `DropdownMenu` and `ContextMenu` are triggered, anchored, dismissed, announced and animated on iOS and Android; the menu item data model; the smallest vocabulary additions (`present.layer`, emitting `behavior.tip`, type-table entry); tests; what is deferred or web only.

Out: any implementation; `HoverCard` (web only, separate decision); `Command` and `Combobox` (separate pickers/web decisions); iPad-specific multi-column context menus beyond standard OS adaptation; submenus, checkbox items, radio items and keyboard shortcuts in menu v1; hover safe-triangle geometry. Decisions already made in the 2026-11-08, overlay and List addenda are not reopened.

## What is true today

- `origin/main` at `dc3f449` generates 34 native components, including `Sheet`, `AlertDialog`, `Dialog`, `Toast`, `BottomNav`, `List` and `Select`.
- `WerewolfLayers.swift` and `WerewolfLayers.kt` implement `WerewolfLayerHost` (with nested hosts inside iOS system sheets), `WerewolfLayerOrder` (`sheet`, `dialog`, `toast`), `WerewolfLayerMotion` (`durationFast`, `durationMedium`, `durationSlow`, `easeEnter`, `easeExit`, `WerewolfMotion.reduced` / `rememberReduceMotion()`) and Android `BackHandler` via `androidx.activity:activity-compose` (already approved by Joey in the 2026-11-16 overlay addendum for `sheet`, `dialog` and `menu` layers).
- `components/spec.schema.json` defines `behavior.present` (`layer`: `sheet` | `dialog`) and already declares `behavior.tip` (`when`, `part`, `label`), while `packages/core/src/native/mapping/behaviors.mjs` lists `tip` in `behaviorKeys` as declared and not emitted yet.
- `packages/core/src/native/mapping/naming.mjs` maps structured native prop types through `nativeObjectTypes` (used by `List` actions).
- `tooltip.spec.json`, `popover.spec.json`, `dropdown-menu.spec.json` and `context-menu.spec.json` have no `structure`, `behavior` or `native` block yet.
- Platform baseline (2026-11-08): iOS 16 / Xcode 15 (Swift 5.9), Android minSdk 24 with a current Compose BOM (`compose.ui`, `compose.foundation`, `compose.animation`, `compose.runtime`, no Compose component library).
- Haptics rule (Chart addendum, Joey answer 1, 2026-11-19): chart scrubbing is the only place a haptic is allowed unless another component asks for one in its own addendum.

## Decisions

Each names the option picked and why. Nothing is carried over from the web unless it is stated.

### 1. Anchoring architecture and layer order

Anchored surfaces sit above normal screen content and inside the active `WerewolfLayerHost` (including the nested host inside an iOS system `.sheet`).

| Surface | Layer role | iOS proposal | Android proposal |
| --- | --- | --- | --- |
| Tooltip | Non-modal hint (`WerewolfLayer.Tooltip` / `tip`) | Accessibility hint on trigger + transient runtime anchored bubble on long press or pointer hover | Same runtime anchored bubble in `WerewolfLayerHost` |
| Popover | Anchored dialog (`WerewolfLayer.Popover`) | System `.popover` (sheet on compact iPhone, floating on iPad) or forced popover on iOS 16.4+ (Open question 2) | Runtime anchored layer in `WerewolfLayerHost` using `IntOffset` anchor bounds + `BackHandler` |
| DropdownMenu | Menu of actions (`WerewolfLayer.Menu`) | System `Menu` (native placement and OS fidelity) or runtime menu layer (Open question 3) | Runtime menu layer in `WerewolfLayerHost` styled with `WerewolfList` row tokens + `BackHandler` |
| ContextMenu | Long-press menu (`WerewolfLayer.Menu`) | System `.contextMenu` (or runtime layer if Open question 3 picks runtime) | Long-press gesture on trigger opening the same runtime menu layer |

Layer stack order in `WerewolfLayerOrder`: content < `popover` / `menu` < `sheet` < `dialog` < `toast` < `tooltip` (matching web `z-sticky` < `z-overlay` < `z-popover` < `z-toast` < `z-tooltip`). Inside an open `Sheet` or `Dialog`, the nested host keeps any menu or popover triggered inside that modal above the modal itself.

On Android and for runtime-drawn anchored layers on iOS, the trigger reports its window bounds via `onGloballyPositioned` / `GeometryReader` (`Anchor<CGRect>`). The host places the surface on the requested `side` (`top`, `bottom`, `left`, `right`) and `align` (`start`, `center`, `end`) separated by `sideOffset` (default `spacing-xs`, 4pt/4dp), flips to the opposite side when remaining space is smaller than the surface height/width, and clamps within `spacing-sm` (8pt/8dp) of the safe-area viewport edges.

### 2. Tooltip: plain text hint and touch trigger

Touch has no pointer hover, and the web spec explicitly forbids putting required information or interactive controls inside a Tooltip.

- **Text-only `content`:** On native, `content` is a `String` (not an arbitrary node slot), because a Tooltip renders one concise line or wrapping text fragment in `color-background-inverse`, `color-text-inverse`, `font-size-sm`, `padding-inline: spacing-sm`, `padding-block: spacing-xs`, `radius-element`, `shadow-med`, capped at `size-panel-sm` (320pt/dp).
- **Triggers:**
  - Pointer / hardware trackpad (iPadOS and Android with mouse): pointer hover opens after `delayDuration` (default 200ms) and closes on pointer exit.
  - Touch (Open question 1): long press on a non-menu trigger opens the visual bubble briefly (auto-dismisses after release or tap elsewhere) without blocking normal tap activation, OR touch relies solely on assistive technology (`accessibilityHint` / `stateDescription`).
- **Accessibility:** Tooltip text is attached directly to the trigger as its accessibility hint (`.accessibilityHint(content)` on iOS; merged description or `stateDescription` hint on Android), never as a separate focusable overlay element. A control must still have its own accessible name (`aria-label` / `label`), matching web guidelines.

### 3. Popover: anchored panel vs phone sheet adaptation

- **Surface tokens:** Raised background (`color-background-raised`), `border-width` border (`color-border`), `radius-container`, `shadow-med`, `padding-inline: spacing-lg`, `padding-block: spacing-md`, width `size-panel-popover` (288pt/dp) clamped to screen width minus `spacing-sm` on each side.
- **iOS choice (Open question 2):** SwiftUI `.popover(isPresented:attachmentAnchor:arrowEdge:)` natively presents a floating anchored card on iPad and automatically adapts to a compact sheet on iPhone. Requiring `.presentationCompactAdaptation(.popover)` forces a floating bubble on iPhone (iOS 16.4+, falling back to system sheet on 16.0 to 16.3), whereas keeping system adaptation treats compact phones like a `Sheet` while keeping iPad anchored.
- **Android runtime layer:** Uses `WerewolfLayerHost` with a transparent scrim (or `color-overlay-scrim` when `modal: true`) that closes on outside tap and `BackHandler`. When `modal` is true, background semantics are hidden and focus moves inside the panel; when `modal` is false, focus remains unconstrained and outside taps dismiss unless consumed.
- **Motion:** Enters over `durationMedium` with `easeEnter` (fade plus 0.95 scale from anchor edge) and exits over `durationFast` with `easeExit` (fade only under `WerewolfMotion.reduced` / `rememberReduceMotion()`).

### 4. DropdownMenu and ContextMenu: shared menu item model

To avoid duplicating menu logic and to avoid an opaque composable slot that cannot expose custom accessibility actions on the trigger, menus take structured item data rather than arbitrary child views:

- **`WerewolfMenuItem`** (registered in `nativeObjectTypes` like `WerewolfListAction`):
  - `id: String`
  - `label: String`
  - `leadingIcon` (optional icon builder)
  - `destructive: Bool` (`Boolean`)
  - `disabled: Bool` (`Boolean`)
  - `action: () -> Void`
  - `WerewolfMenuSection(title: String? = nil, items: [WerewolfMenuItem])` (or item list with separator/group boundaries) so sections map to `DropdownMenuLabel` (`font-size-xs`, `font-weight-medium`, `color-text-secondary`) and `DropdownMenuSeparator` (`border-width` `color-border`).
- **Look of rows:** Uses `dropdown-menu.spec.json` item bindings (`size-element-md` height on mouse, 36pt/dp on touch, `radius-item`, `padding-inline: spacing-sm`, `gap: spacing-sm`, `font-size-sm`, `color-text-primary`, `color-text-danger` when `destructive`, `color-text-disabled` / `color-icon-disabled` when `disabled`, `color-overlay-hover` on highlight/press) inside a `color-background-raised`, `radius-container`, `border-width` `color-border`, `shadow-med` container at least 192pt/dp wide (or `size-panel-popover` max).
- **ContextMenu trigger:** Wraps the child content slot. On Android, a non-moving long press (`detectTapGestures(onLongPress = ...)` using platform `LocalViewConfiguration.current.longPressTimeoutMillis`) opens `WerewolfLayer.Menu` anchored to the press point or trigger bounds. `longPressDelay` (500ms web default) is deferred to the OS timeout.
- **Accessibility:**
  - DropdownMenu trigger announces popup/menu semantics and expands/focuses the first enabled menu item on open; dismissing returns focus to the trigger.
  - ContextMenu attaches every non-disabled item in `items` as a named accessibility custom action directly on the trigger (`.accessibilityAction(named:)` / `semantics { customActions = ... }`), matching the List swipe-actions rule so VoiceOver and TalkBack users never have to discover a long press.
- **v1 scope (Open question 5):** Standard action items, `destructive` items, `disabled` items, optional `leadingIcon`, section headings and separators ship in v1. Submenus (`Sub`, `SubTrigger`, `SubContent`), `CheckboxItem`, `RadioGroup`/`RadioItem`, `shortcut` badges and `inset` alignment are deferred to v2 unless Joey asks for checkbox/radio items now.

### 5. Reduce motion, right to left, dark and light, largest text

- **Reduce motion:** Anchored layers keep opacity fades over `durationFast` / `durationMedium` with `easeEnter` / `easeExit` and drop all scale or directional slide offset (`WerewolfMotion.reduced` / `rememberReduceMotion()`), matching the web overlay addendum.
- **Right to left:** `align: .start` and `.end` resolve via layout direction (`@Environment(\.layoutDirection)` / `LocalLayoutDirection`), placing `side: .left`/`.right` flipping and row icon leading/trailing order cleanly in RTL.
- **Dark and light:** All surfaces read `WerewolfTokens` dynamically (`color-background-inverse` for Tooltip, `color-background-raised` for Popover and menus, `color-border`, `color-overlay-hover`).
- **Largest text:** Tooltip, Popover and menu items wrap text cleanly with no hard line cap at accessibility text sizes (`werewolfLargeText` / `rememberLargeText()`), and menu containers scroll vertically when content exceeds the available viewport minus `spacing-sm` top and bottom margins.

## Vocabulary: the smallest addition

The rule from the earlier addenda holds: **the runtime owns anchoring, collision flipping, back handling and long-press detection; specs declare the surface bindings and layer role.**

1. **Extend `present.layer`:** Add `"popover"` and `"menu"` to `PRESENT_LAYERS` in `components/spec.schema.json` and `packages/core/src/native/check.mjs` (used by `Popover`, `DropdownMenu`, `ContextMenu`).
2. **Emit `behavior.tip`:** Already present in `components/spec.schema.json` (`when`, `part`, `label`) and declared in `packages/core/src/native/mapping/behaviors.mjs`. Move `tip` into `emittedBehaviors` to emit `Tooltip` (`WerewolfTooltip`) wrapping its trigger slot with the hint and optional runtime bubble.
3. **Type-table entries in `packages/core/src/native/mapping/naming.mjs`:** Add `WerewolfMenuSection` / `[WerewolfMenuSection]` (or `[WerewolfMenuItem]`) for structured menu items, similar to `leadingActions` / `trailingActions`.
4. **No new binding role, token or `kind`.** `z-index` and `ring-offset-color` remain `native: skip` in `components/binding-properties.json`.
5. **Runtime files:** Extend `WerewolfLayers.swift` and `WerewolfLayers.kt` with anchor measurement, collision-flipping placement (`WerewolfAnchorPlacement`), `WerewolfLayer.Popover`, `WerewolfLayer.Menu`, `WerewolfLayer.Tooltip`, `WerewolfMenuItem`, `WerewolfMenuSection` and `WerewolfMenuContent`. Compose continues to use only `androidx.compose.ui`, `foundation`, `animation`, `runtime`, and the already-approved `androidx.activity:activity-compose` for `BackHandler`.

## Interfaces this addendum produces

| Piece | iOS | Android |
| --- | --- | --- |
| Tooltip | `WerewolfTooltip(_ content: String, side: WerewolfOverlaySide = .top, align: WerewolfOverlayAlign = .center, disabled: Bool = false, content: () -> Content)` | `@Composable WerewolfTooltip(content: String, modifier: Modifier = Modifier, side: WerewolfOverlaySide = WerewolfOverlaySide.Top, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center, disabled: Boolean = false, trigger: @Composable () -> Unit)` |
| Popover | `WerewolfPopover(isPresented: Binding<Bool>, modal: Bool = false, side: WerewolfOverlaySide = .bottom, align: WerewolfOverlayAlign = .center, trigger: () -> Trigger, content: () -> Content)` | `@Composable WerewolfPopover(open: Boolean, onOpenChange: (Boolean) -> Unit, modifier: Modifier = Modifier, modal: Boolean = false, side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Center, trigger: @Composable () -> Unit, content: @Composable () -> Unit)` |
| DropdownMenu | `WerewolfDropdownMenu(sections: [WerewolfMenuSection], isPresented: Binding<Bool>? = nil, side: WerewolfOverlaySide = .bottom, align: WerewolfOverlayAlign = .start, trigger: () -> Trigger)` | `@Composable WerewolfDropdownMenu(sections: List<WerewolfMenuSection>, modifier: Modifier = Modifier, open: Boolean? = null, onOpenChange: ((Boolean) -> Unit)? = null, side: WerewolfOverlaySide = WerewolfOverlaySide.Bottom, align: WerewolfOverlayAlign = WerewolfOverlayAlign.Start, trigger: @Composable () -> Unit)` |
| ContextMenu | `WerewolfContextMenu(sections: [WerewolfMenuSection], disabled: Bool = false, content: () -> Content)` | `@Composable WerewolfContextMenu(sections: List<WerewolfMenuSection>, modifier: Modifier = Modifier, disabled: Boolean = false, content: @Composable () -> Unit)` |
| Menu data | `WerewolfMenuItem(id:label:destructive:disabled:leadingIcon:action:)`, `WerewolfMenuSection(title:items:)` | `WerewolfMenuItem(id, label, destructive, disabled, leadingIcon, onSelect)`, `WerewolfMenuSection(title, items)` |

## What each platform keeps and drops

| Web prop or behavior | Native |
| --- | --- |
| Tooltip `content`, `side`, `align`, `disabled`, `open`, `defaultOpen`, `onOpenChange` | Kept (`content` narrowed to `String`; `sideOffset` uses token `spacing-xs` by default) |
| Tooltip `delayDuration` | Kept for pointer hover; touch uses long-press or hint only |
| `TooltipGroup` | Deferred (no hover travel across touch toolbar icons) |
| Popover `open`, `defaultOpen`, `onOpenChange`, `modal`, `side`, `align`, `sideOffset` | Kept (`PopoverAnchor` and `asChild` deferred/implicit in trigger slot) |
| DropdownMenu / ContextMenu `open`, `defaultOpen`, `onOpenChange`, `modal`, `side`, `align`, `sideOffset`, `destructive`, `disabled`, `leadingIcon` | Kept via `WerewolfMenuSection` / `WerewolfMenuItem` |
| Menu submenus (`Sub`, `SubTrigger`, `SubContent`), `CheckboxItem`, `RadioGroup`/`RadioItem`, `shortcut`, `inset`, `loop`, `asChild`, `longPressDelay`, `avoidCollisions`, `collisionPadding` | Deferred (collision avoidance is automatic on platform layers) |

## Testing

1. **Spec and vocabulary.** Validate `present.layer` enum expansion (`popover`, `menu`), `behavior.tip` emission rules, `WerewolfMenuSection` type-table mapping and invalid-spec failures (`WW_NATIVE_SPEC`).
2. **Goldens and structural lint.** Goldens for `WerewolfTooltip`, `WerewolfPopover`, `WerewolfDropdownMenu` and `WerewolfContextMenu` on both platforms; verify zero hardcoded colors, zero stray numeric literals, valid `werewolfHitArea()` on interactive triggers/items and zero Compose component-library imports.
3. **Token binding checks.** Verify `colorBackgroundInverse`, `colorTextInverse`, `colorBackgroundRaised`, `colorBorder`, `radiusContainer`, `radiusElement`, `radiusItem`, `shadowMed`, `spacingSm`, `spacingXs`, `colorTextDanger`, `colorOverlayHover`, `sizePanelPopover`, `sizePanelSm` appear in their generated branches.
4. **Runtime tests.** Verify `WerewolfLayerOrder` strictly orders `Menu`/`Popover` < `Sheet` < `Dialog` < `Toast` < `Tooltip`; verify Android `BackHandler` dismisses top `Popover` or `Menu` before closing underlying screens; verify ContextMenu registers custom accessibility actions for every non-disabled item; verify reduce-motion flags drop scale/offset transitions.
5. **Manual gate.** On physical devices and simulators (iOS 16+ and Android API 24+): Popover near screen edges (flip and clamp), Popover/Menu opened from inside a Sheet, ContextMenu long-press vs scroll view cancellation, VoiceOver/TalkBack focus return on dismiss, Dynamic Type 2.0 wrapping and RTL layout alignment.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| System `Menu` / `.contextMenu` on iOS ignores exact Werewolf item tokens (`radius-item`, `color-background-raised`, `color-overlay-hover`) | iOS menu appearance diverges from web and Android | Offer explicit choice in Open question 3; document any OS-owned visual difference in the component native notes |
| iOS `.popover` automatically turns into a Sheet on iPhone widths | Compact phones get a bottom sheet instead of an anchored popover | Offer explicit choice in Open question 2 (`.presentationCompactAdaptation(.popover)` vs system sheet) |
| Long press on ContextMenu conflicts with parent `ScrollView` / `List` swipe | Accidental menu open during scroll or swipe | Require zero-drag tolerance matching `WerewolfSwipe` slop and platform `longPressTimeout` |
| Tooltip bubble on touch conflicts with a button's normal tap or long-press `ContextMenu` | Trigger becomes confusing or unusable | Clarify in Open question 1; disallow attaching both Tooltip bubble and ContextMenu to the same trigger |

## Open questions for Joey

1. **Tooltip on touch phones.** Should `WerewolfTooltip` attach its text as an accessibility hint (`accessibilityHint` / `stateDescription`) on touch phones and show the visual bubble only on pointer hover (iPadOS / desktop / Android mouse), or should it also show a transient visual bubble on long press? *Recommendation:* accessibility hint on touch + visual bubble on pointer hover (keeps long press free for `ContextMenu` and avoids fighting button taps; optionally revisit if an explicit long-press preview is wanted).
2. **iOS Popover on iPhone.** On iOS, should `WerewolfPopover` use the system `.popover` (which floats on iPad and adapts to a `.sheet` on iPhone) or force a floating anchored popover on iPhone as well (`.presentationCompactAdaptation(.popover)` on iOS 16.4+, or the runtime anchored layer)? *Recommendation:* use the runtime anchored layer on Android and system `.popover` on iOS (letting iPhone use the sheet adaptation, consistent with DESIGN.md 9.9 and Sheet answer 1), or confirm if forced compact popover is preferred.
3. **iOS DropdownMenu and ContextMenu rendering.** Should iOS use SwiftUI's system `Menu` and `.contextMenu` (OS placement, keyboard support and native feel, at the cost of ignoring exact Werewolf menu surface tokens) or the `WerewolfLayerHost` runtime menu layer (exact Werewolf tokens, identical to Android)? *Recommendation:* system `Menu` and `.contextMenu` on iOS (consistent with using system `.sheet` for Sheet) while listing the visual difference under "Different on iOS".
4. **ContextMenu haptic on Android.** Chart addendum answer 1 restricted custom haptics to chart scrubbing. Should Android long-press ContextMenu keep zero custom haptics or emit one long-press haptic (`LongPress`) to match iOS `.contextMenu`'s system feedback? *Recommendation:* permit one system-standard long-press haptic (`HapticFeedbackType.LongPress` on Android) solely on ContextMenu activation so long press feels identical on both platforms.
5. **Menu v1 scope.** Confirm shipping action items, `destructive`, `disabled`, `leadingIcon`, section headings and separators in v1 while deferring submenus, `CheckboxItem`, `RadioGroup`/`RadioItem` and `shortcut` badges to v2? *Recommendation:* yes, keep v1 to action menus + sections/separators and add toggleable/radio items in v2.

## Suggested order of work

None of this starts before Joey answers the five questions above. In order, each its own commit: (a) schema and vocabulary commit (`present.layer` extension, `tip` emission activation, `WerewolfMenuItem` / `WerewolfMenuSection` type-table entries, vocabulary tests); (b) `WerewolfLayers` runtime extension on both platforms (anchoring, collision flip, `BackHandler`, menu renderer, Tooltip behavior); (c) `Tooltip`; (d) `Popover`; (e) `DropdownMenu` and `ContextMenu`; (f) docs platform mode updates and `docs/release.md` manual gate items.

## What this changes in the repository

Only `docs/specs/2026-11-19-native-anchored-overlays-design.md` and an entry in `docs/DECISIONS.md` in this PR. Later implementation touches `components/spec.schema.json`, `components/{tooltip,popover,dropdown-menu,context-menu}.spec.json`, `packages/core/src/native/` (check, naming, behaviors, emit, `WerewolfLayers.swift`, `WerewolfLayers.kt`), `packages/cli/consumers/native/`, docs pages and `docs/release.md`.
