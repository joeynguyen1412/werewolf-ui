# Native layered surfaces (wave C): addendum

Date: 2026-11-16. Status: addendum proposed for Joey's review; no decision below is final until he answers the [open questions](#open-questions-for-joey). Nothing here is built; this PR changes docs only. Checked against `origin/main` at `8acc11f`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md) ("Motion", "Dependency policy") and answers task 2.8, wave C, of [docs/plans/2026-11-08-native-codegen-plan.md](../plans/2026-11-08-native-codegen-plan.md): "starts with a spec addendum for Joey".

## Why now

Joey approved a project that builds whole app screens natively in SwiftUI and Jetpack Compose from the generated Werewolf components. The first wave of native components that project needs is **BottomNav, a new List, Sheet, AlertDialog, Toast and Select**. Four of the six are layered surfaces (they draw above the screen), and the 2026-11-08 design left "the native equivalents of enter and exit motion for layered surfaces" open. This document closes that gap with the smallest new vocabulary it can.

## Scope

In: how a Sheet, AlertDialog and Toast are presented, dismissed, announced and animated on iOS and Android; the bottom inset contract; BottomNav's surface and motion; Select's list on a bottom Sheet; the new vocabulary (one behavior key, one role activation); tests; what stays web only.

Out: any implementation, the List component's own design (only what Select needs from it is stated here), Dialog (it follows AlertDialog's layer and is a later commit), Tooltip, Popover, DropdownMenu, side and top Sheets, iPad and large-screen adaptations, a runtime accent. Decisions already made in the 2026-11-08 design are not reopened.

## What is true today

- The native generator emits a view per spec from `structure` (kinds `box`, `text`, `slot`, `shape`, `icon`, `field`, `spinner`, `divider`), role-based bindings and a closed list of behaviors: `busy`, `clear`, `progress`, `pulse`, `reveal`, `select`, `step`, `tip`, `toggle` (`packages/core/src/native/mapping/behaviors.mjs`). `tip` is declared and not emitted.
- The handwritten runtime (`packages/core/src/native/runtime/{ios,android}`) holds the theme, fonts, icons, `WerewolfMotion` / `rememberReduceMotion()`, the overlay, focus-ring, hit-area and press-scale helpers, and two drawn helpers (Meter, SpinnerArc). It is seed independent and references tokens only through `WerewolfTokens`.
- `WerewolfTokens` already carries `easeStandard`, `easeEnter`, `easeExit` (as `WerewolfEasing` control points), `durationFast` (160ms), `durationMedium` (250ms), `durationSlow` (400ms), `colorOverlayScrim`, `shadowLow/Med/High`, `radiusPage`, `radiusContainer`, `radiusFull`, `sizeTargetMin` (44), the `size-panel-*` widths, `colorBackgroundMaterialThin/Thick`, `colorBorderMaterialEdge` and the spacing steps. `z-index` and `spacing-safe-*` are web only and absent. So no token build change is needed for this addendum.
- `sheet`, `alert-dialog`, `toast`, `select` and `bottom-nav` have no `structure`, `behavior` or `native` block yet. `binding-properties.json` marks `margin-bottom` (BottomNav's gap above the safe area) `native: skip`, `z-index`, `filter-blur` and `ring-offset-color` `native: skip`, and `inset-shadow` `deferred`.
- Web motion for layers (DESIGN.md 11, `packages/tokens/src/tailwind.mjs`): enter with `ease-enter`, `duration-slow` for dialogs, sheets and scrims, `duration-medium` for toasts; exit with `animate-exit-*` keyframes on `ease-exit`: `fade` and `scale` (to 0.95) take `duration-fast`, `slide-*` and `collapse` take `duration-medium`. Layers stack `z-sticky` < `z-overlay` < `z-popover` < `z-toast` < `z-tooltip`.

## Decisions

Each decision names the option picked and why.

### 1. Presentation: one runtime layer host on both platforms

Options considered:

| Option | iOS | Android |
| --- | --- | --- |
| System presentation | `.sheet` with `presentationDetents` (iOS 16) | none in `compose.ui` or `compose.foundation` without a component library; the closest is `androidx.compose.ui.window.Dialog` as a bottom-anchored window |
| Runtime layer host (picked) | A `ZStack` layer above the app content, mounted by `WerewolfRoot` | A `Box` layer above the app content, mounted by `WerewolfTheme` |

Picked: **the runtime layer host on both platforms**, a handwritten helper like Meter, not generated. The generated Sheet, AlertDialog and Toast are the surfaces drawn inside it.

Why:

1. **Stacking matches the web.** On the web a toast sits above a dialog (`z-toast` > `z-overlay`) and a confirmation sits above a sheet. A system sheet is its own presentation: a toast, or an AlertDialog opened from inside the sheet, would draw behind it unless re-hosted inside every presentation. Android `Dialog` windows have the same problem for a Toast. One host with ordered layers gives one rule on both platforms: sheet below dialog below toast.
2. **The Werewolf surface is drawn from tokens.** A system sheet owns its dimming color, its corner radius before iOS 16.4 and its animation. The Werewolf scrim is `color-overlay-scrim`, the corners are `radius-page`, the motion is `ease-enter` / `ease-exit` and the three durations. Only a host we draw can use them on every OS version in the baseline (iOS 16).
3. **Reduce motion can be honored exactly** (decision 7). A system presentation cannot be told to show its end state at once on every OS version.
4. **One vocabulary.** The same host, the same layer kinds and the same motion table serve both platforms and every later layered surface (Dialog, Popover on a phone).

What is given up, stated plainly: the system sheet's drag physics and rubber-banding, iPad form-sheet and popover adaptation, and the free modal behavior of a separate window. The runtime rebuilds the parts users feel (drag to dismiss with the spec's thresholds, scrim tap, back, modal accessibility, keyboard avoidance), and the manual checklist covers VoiceOver, TalkBack and the keyboard on a device. Whether that trade is acceptable is open question 1, because it is a product call about platform feel; the recommendation is yes.

**How the surface, scrim and radius are drawn on the host:**

- The host draws the **scrim** as a full-bleed fill of `colorOverlayScrim`, tappable when the layer is dismissible, with an accessibility action named by `dismissLabel` (default `Close`).
- The generated surface (spec `content` part) draws its own fill (`color-background-raised`), 1px border (`color-border`, only on the edge that faces the content, as on the web), `shadow-high`, padding `spacing-xl`, gap `spacing-lg` and corners. For a bottom Sheet the top corners are `radius-page` for sizes `sm` and `lg`, none for `full`, the web compound variants. For an AlertDialog all four corners are `radius-page`. This is bindings the generator already handles (roles `fill`, `stroke`, `strokeWidth`, `corner`, `elevation`, `inset`, `gap`).
- The host places the surface: bottom-anchored full width for a Sheet, centered with a maximum width for an AlertDialog (`size-panel-lg` for `md`, `size-panel-md` for `sm`, and never wider than the screen minus `spacing-lg` on each side, DESIGN.md 9.9), bottom-center above the inset for a Toast. Placement and layering are the runtime's; they are not spec bindings.
- The surface is clipped to its corners so the scrim and the content never show a seam; the shadow is drawn outside the clip with the existing elevation emitter (approximated, like the rest of the native shadows).
- The bottom safe area is added by the host to the surface's own `spacing-xl` bottom padding, the native twin of `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]`. The side and top safe areas are added to the left, right and (for `full`) top padding the same way.

### 2. Detents `sm`, `lg`, `full`

The web sizes for a bottom Sheet are maximum heights (`max-h-1/3`, `1/2`, `3/4`, `h-dvh`): the sheet hugs its content up to the cap, then scrolls. Natively:

| Native size | Web size | Height |
| --- | --- | --- |
| `sm` | `sm` | Content height, at most one third of the host height |
| `lg` | `lg` | Content height, at most three quarters of the host height |
| `full` | `full` | The host height (top safe area included in the top padding), no corners |

- `md` (the web default, one half) is **not generated natively** and is listed in the Sheet's `native.deferred.variant`. Hugging content makes the step between `sm`, `md` and `lg` invisible on a phone for most content; the three left are the three jobs of DESIGN.md 9.9 (short choice, scrolling content, full page). The native default is `lg` (hug up to three quarters), which is the safe choice: short content hugs and tall content scrolls; `sm` is chosen when a short list must stay short. The props table shows "Different on iOS and Android" for `size`.
- There are no resting snap points and no expand gesture in v1: a Sheet is one height. A resizable detent is deferred.
- Heights are fractions of the host (the usable area inside the safe area, the keyboard excluded while it is up), not points, so no number enters a spec binding. The fractions are the web's own caps, held in one named table in the runtime (`WerewolfDetent`) and compared with `sheet.tsx` by a test (testing item 4).
- Only the bottom edge exists natively (`side="bottom"`). `top`, `left` and `right` stay web only and are listed as deferred. The Sidebar sheet and a form in a right Sheet become a bottom Sheet on phones already (DESIGN.md 9.9), which is what the native screens use.

### 3. Dismissal

| Gesture | Sheet | AlertDialog | Toast |
| --- | --- | --- | --- |
| Swipe down | Yes, when `swipeToDismiss` (default true), from the handle or header always, from the body only when its scroll is at the top | No | Down, toward the edge (bottom-center) |
| Scrim tap | Yes, when `dismissOnScrim` (default true) | **No** (as on the web) | Not a scrim |
| Android back, predictive back | Closes (see below) | Cancels | Not handled; a toast never takes the back event |
| Escape (VoiceOver two-finger scrub), TalkBack dismiss action | Closes | Cancels | Dismisses the focused toast |
| Close button | `showCloseButton` deferred natively (decision 4); the drag handle is the visible affordance | None | `dismissible` Dismiss button, kept |

Swipe thresholds are the spec's own, applied by the runtime: release closes when the drag passes 25 percent of the sheet height or 80pt/dp, or the release speed is at least 500pt/s (0.5 px/ms) downward; otherwise the sheet snaps back over `durationMedium` with `easeStandard`. Dragging up is resisted and never grows the sheet. The scrim fades with the offset. These are behavior constants, not design tokens: they live once in the runtime as named constants (`WerewolfSheetDismiss.distanceFraction`, `.distance`, `.velocity`) and a test compares them with `sheet.spec.json`'s `swipeToDismiss` text so the two cannot drift (testing item 4).

**Android back.** The host handles back so a layer closes before the screen behind it: the topmost dismissible layer consumes back, an AlertDialog consumes it as Cancel. This needs a back handler, and `compose.ui`, `compose.foundation`, `compose.animation` and `compose.runtime` do not all provide one on every BOM: the platform back dispatcher is reached through `androidx.activity:activity-compose` (`BackHandler`, `PredictiveBackHandler`), which every Compose app already has, but which the dependency policy does not list. This is open question 3. Until Joey answers, the runtime is specified as: back closes the topmost layer with its normal exit animation; predictive back is honored by the system's own back-gesture preview only (the sheet does **not** follow the gesture progress in v1), and progress-following is deferred. Predictive back needs `android:enableOnBackInvokedCallback="true"` in the app's manifest, which `init --platform android` prints as a hint (it never edits the manifest).

### 4. Modal accessibility

A Sheet and an AlertDialog are modal: everything behind them is not reachable by assistive technology or keyboard, and they get a name.

| Need | iOS | Android |
| --- | --- | --- |
| Modal | `.accessibilityAddTraits(.isModal)` on the surface, content behind `.accessibilityHidden(true)` while a modal layer is open | The content behind gets `semantics { hideFromAccessibility }` where the BOM offers it, and `Modifier.clearAndSetSemantics {}` on older BOMs (the content stays visible, it is only removed from the accessibility tree); the surface is `isTraversalGroup` with `paneTitle` |
| Name | `.accessibilityLabel(title)` on the surface and, when the title is a view, `accessibilityElement(children: .contain)`; AlertDialog also exposes its description as the hint | `semantics { paneTitle = title }` on the surface (TalkBack announces it when the pane appears) |
| Focus on open | `@AccessibilityFocusState` moves VoiceOver to the title (Sheet) or to Cancel (AlertDialog, as the web) | `FocusRequester` on the title (Sheet) or Cancel (AlertDialog); the pane title is announced by TalkBack |
| Close | `.accessibilityAction(.escape)` (two-finger scrub) and a named scrim action | `semantics { dismiss { } }` and a named scrim action |
| Return | Focus returns to the control that opened the layer (the host remembers it) | Same |

- The title is required: a Sheet or AlertDialog without a `title` (the spec's `SheetTitle` / `AlertDialogTitle`) does not compile; the same rule as `iconOnly` Buttons taking a required label. `description` is required on AlertDialog, as on the web.
- The drag handle is one accessibility element named by `handleLabel` (default `Close`) that closes the sheet when activated, as the spec says, so the swipe is never the only way.
- Keyboard rows in the spec (`Escape`, `Tab` trap) are not generated; hardware keyboards close with Escape through the same dismissal path, and Tab stays inside the surface because the content behind is out of the focus order.
- The scrim and its action are the only extra element; they carry `Close` (Sheet) or nothing (AlertDialog, where the scrim is inert and not exposed).

### 5. Keyboard avoidance (Sheet with fields)

The Sheet is bottom-anchored inside the host, so the keyboard inset is read from the platform and applied once:

- iOS: the host respects the keyboard safe area (it does not ignore it), so the surface rises with the keyboard. The usable height for the cap is measured with the keyboard up, so `lg` never grows taller than the space left.
- Android: the host reads `WindowInsets.ime` (Compose `foundation` insets API) and pads the surface's bottom by it; the app must resize for insets (`enableEdgeToEdge`, or `windowSoftInputMode="adjustResize"` on older setups), which the init hint also states.
- The focused field is scrolled into view inside the Sheet body (a scroll container is the surface's body when its content exceeds the cap).
- The keyboard inset replaces, not adds to, the bottom safe area while it is up (the keyboard already covers it), as the system does.
- Dragging the sheet down while a field is focused first dismisses the keyboard (interactive dismissal is not rebuilt; the drag past the threshold closes both).

### 6. Motion mapping: `ease-enter`, `ease-exit` and exit durations

The 2026-11-08 design said enter and exit motion "is not needed by the pilots" and left a table for wave C. This is that table. The tokens are all native outputs already (`easeEnter`, `easeExit`, `durationFast`, `durationMedium`, `durationSlow`); what is new is the mapping, which lives in one runtime table (`WerewolfLayerMotion`) so no component repeats it.

| Layer | Enter | Exit |
| --- | --- | --- |
| Scrim | Fade in, `durationSlow`, `easeEnter` (the web overlay transition) | Fade out, `durationFast`, `easeExit` (`animate-exit-fade`) |
| Sheet surface (bottom) | Rises from below its own height to rest with a fade, `durationSlow`, `easeEnter` (`transition-[translate,opacity]`, `starting:`) | Slides down its own height and fades, `durationMedium`, `easeExit` (`animate-exit-slide-bottom`) |
| AlertDialog surface | Scale from 0.95 to 1 and fade, `durationSlow`, `easeEnter` (`starting:scale-95 starting:opacity-0`) | Scale to 0.95 and fade, `durationFast`, `easeExit` (`animate-exit-scale`) |
| Toast | Rises from below the edge and fades, `durationMedium`, `easeEnter` | Slides down toward the edge and fades, `durationMedium`, `easeExit` (`animate-exit-slide-bottom`) |
| Snap back after an aborted drag | `durationMedium`, `easeStandard` | None |

- A layer stays mounted while its exit runs, then is removed (the native twin of `data-[state=closed]:animate-exit-*`), so the screen behind never flashes.
- The 0.95 of the scale motion is the web keyframe's own number. It is held as one named constant (`WerewolfLayerMotion.dialogScale`) and a test reads `packages/tokens/src/tailwind.mjs` and fails if the web value changes, the same pattern as the Switch `calc()` equivalence test (testing item 4).
- Which exit duration an exit takes follows the web rule in `tailwind.mjs` (`slide-*` and `collapse`: medium; `fade`, `scale`: fast); the test derives it from that function instead of copying it.
- Animations run on the `animation` role the generator already emits for tokens (`motion`); the layer motion is a runtime helper because the vocabulary has no `starting` or `exit` concept and adding one would be the first step to the second compiler the 2026-11-08 design warns about (see [Vocabulary](#vocabulary-the-smallest-addition)).

### 7. Reduce motion

When the system reduce-motion setting is on (`WerewolfMotion.reduced` on iOS, `rememberReduceMotion()` on Android), **every enter and exit shows its end state at once**: the layer appears or disappears in a single frame with no translation, scale or fade, the scrim included. Dragging a Sheet still follows the finger (that is direct manipulation, not decoration), but the snap back and the dismiss finish at once. The Toast stack, the progress of a queue, and every other animated change in this addendum use the same helper. This is stricter than the web (a fade under `prefers-reduced-motion`) and is the rule asked for this wave; the web keeps its fade.

### 8. Toast: placement above `werewolfBottomInset`, and its queue

**The inset contract.**

| Platform | Name | Type | Default |
| --- | --- | --- | --- |
| iOS | `EnvironmentValues.werewolfBottomInset` | `CGFloat` (points) | `0` |
| Android | `LocalWerewolfBottomInset` | `compositionLocalOf<Dp>` | `0.dp` |

Meaning: the height, measured from the bottom edge of the **safe area**, that an app shell's own bottom chrome occupies, for example a bottom navigation bar and its gap. The platform safe area is always added by the host; the contract is only for what sits above it.

- The shell sets it. In the common case it does not need to: the generated `WerewolfBottomNav` reports the height it occupies (its capsule plus its bottom gap) to the host, which exposes it through the same value. An app with its own bar sets the value itself: `.environment(\.werewolfBottomInset, 56)` on iOS, `CompositionLocalProvider(LocalWerewolfBottomInset provides 56.dp)` on Android. An explicit value wins over a reported one.
- **Toast** sits at its bottom-center position `spacing-lg` above the safe area **plus** `werewolfBottomInset`, so it never covers the navigation bar.
- **Sheet and AlertDialog do not consume it.** They are modal and draw above the bar with the scrim over it, as on the web (`z-overlay` above `z-sticky`). The instruction listed the contract as for "Toast and Sheet"; the Sheet reads it in no v1 case, and the value stays general so a non-modal bottom surface can adopt it later. If Joey wants a modal sheet to stop above the bar instead, that is a different product choice (open question 6).
- It is read when the layer is placed and again on change (the bar can hide or resize, for example when the keyboard opens), and the Toast animates to its new position with `durationMedium` and `easeStandard` (instant under reduce motion).

**Placement.** Native v1 has `bottom-center` only. The other five positions (corners, `top-center`) are listed in `native.deferred`. `bottom-center` is the phone placement: full width up to `size-panel-md`, centered, `spacing-lg` from the sides.

**Queue (runtime, not generated).** `WerewolfToaster` is the one host for toasts; the app calls `toaster.show(...)` (Swift: `@Environment(\.werewolfToaster)`; Kotlin: `LocalWerewolfToaster.current`). Rules, taken from the web spec:

- Maximum `maxVisible` (default 3) shown at once; the rest wait in order and appear as a visible one closes. Same `id` updates the toast in place instead of adding one.
- Stacked: the newest in front, each older one 5 percent smaller and peeking out by `spacing-sm`, the same as the web stack. Spreading on hover or focus has no touch equivalent; the stack spreads while a toast is being swiped or when VoiceOver or TalkBack focus is inside it.
- `duration` (default 4000ms, `0` keeps it) counts down only while the app is in the foreground and no toast is being touched or focused by assistive technology.
- Every toast is announced politely (iOS `UIAccessibility.post(.announcement)`, Android `liveRegion = Polite`) and never takes focus. A toast with an action carries `altText`, as on the web, and a longer default duration.
- The generated `WerewolfToast` is the visible surface (variant icon, title, description, one action, Dismiss) from the spec's `structure`; it is drawn by the toaster, not placed by the app.

### 9. BottomNav: glass surface and motion on native

**Surface.** The web capsule is `material-thin`: `color-background-material-thin`, blur, saturation, `color-border-material-edge` and `shadow-med`, on `radius-full`. Natively:

- **Picked: the token fill plus the token edge and shadow, with no backdrop blur in v1.** `color-background-material-thin` is solved at build time so primary and secondary text keep 4.5:1 over pure black and over pure white with no help from blur (DESIGN.md 5.8), so the capsule is legible and on-system with nothing else. It is the same on both platforms.
- Backdrop blur is not reproduced. SwiftUI has no arbitrary-radius backdrop blur except a system `Material`, whose tint would stack on the token fill and change the contrast the build solved; Compose has no backdrop blur without a library. `filter-blur` is already `native: skip` and stays so. Adding a system `Material` under the token fill on iOS is open question 4; the recommendation is not to, until Joey sees it on a device.
- The capsule's gap above the safe area (`margin-bottom: spacing-sm`) is today `native: skip` in `binding-properties.json`. This addendum **activates the existing `margin` role** for `margin-bottom` so the generated BottomNav owns its gap (otherwise every app re-types it): the emitter writes an outer bottom padding on the component's root, outside the background. This is the only binding-vocabulary change; it needs no new role, only `native: skip` removed. Nothing else binds `margin-bottom`, so no other component moves (a test pins that).
- BottomNav reports its occupied height to the host for `werewolfBottomInset`: the capsule height plus the gap, measured, not computed from tokens.

**Items and motion.** Items keep their bindings (`size-element-xl` minimum height, `color-icon-*`, selected `color-accent-muted`, the filled `activeIcon`). Pressed is the existing overlay and press scale through the reduce-motion helper. The selection indicator is one pill that slides between equal-width items over `durationMedium` and `easeStandard` (the spec's `indicator`), moved by an animated offset; under reduce motion it jumps. The count badge keeps the AGENTS.md exception (solid `color-danger`, `color-text-on-danger`, `radius-full`). Navigation is `selectedValue` plus `onSelect`, controlled only; BottomNav never navigates by itself (as `value` on the web). `showLabels` and `countLabel` map to props. Accessibility: a container named by `label` holding one button per destination, the current one with the selected trait (`.isSelected` on iOS, `selected = true` on Android), which is the native reading of `aria-current="page"`. They are not exposed as tabs, because the web spec says they are links and not tabs. `asChild` and `href` are web only.

BottomNav is not a layer: it is a normal view the app places at the bottom of its shell.

### 10. Select: options open in a bottom Sheet built on a List

- The Select trigger is generated from its spec like Input (same fill, border, sizes, `invalid`, `disabled`, `placeholder`, `leadingIcon`, chevron from `WerewolfIcons.chevronDown`). Activating it presents a **bottom Sheet** whose body is a `WerewolfList`.
- **Sheet size:** `sm` while the options fit in a third of the host, otherwise `lg` (the Sheet already hugs, so Select asks for `lg` and lets content decide, with one rule: no search field in v1). This is the "Short choice (sort, pick one): a bottom Sheet `size="sm"`" row of DESIGN.md 9.9, extended to long lists by the cap.
- **What Select needs from List** (the List component's own design is a separate document and is not decided here): single-select rows with a title, optional leading icon and a trailing `check` indicator on the selected one (`WerewolfIcons.check`); a row minimum height of `size-element-lg` (44pt touch-first); group headings and separators (the web `SelectLabel`, `SelectSeparator`); the `select` behavior already in the vocabulary (`behavior.select` with an `item` tree) as the contract between a List and the thing that owns the value. Select does not redraw rows; it passes `value`, options and `onValueChange` to the List and closes the Sheet on a pick, after the Sheet's exit starts so focus returns to the trigger.
- **Sheet title:** a Sheet needs a name (decision 4), so Select gets a native-only required prop `sheetTitle` (`platforms: ["ios", "android"]`), shown as the Sheet title and read by assistive technology. The web `aria-label` rule does not apply.
- Props that stay web only and are listed deferred: `position`, `side`, `align`, `sideOffset`, `item-aligned`, `name`, `required`, `dir`, typeahead (`A to Z`) and the keyboard rows. `open` / `defaultOpen` / `onOpenChange` are generated because the host controls the layer.
- On iPad and other large widths the same bottom Sheet is used in v1. A popover presentation is deferred with the web's `popper` mode.

### 11. AlertDialog stays centered

AlertDialog is the `dialog` layer: centered, `radius-page`, `shadow-high`, `spacing-xl` padding, width `size-panel-lg` (`md`) or `size-panel-md` (`sm`) and never wider than the screen minus `spacing-lg` on each side (DESIGN.md 9.9: "Stays a centered dialog"). It has no corner close, no scrim tap, no swipe. Focus starts on Cancel. Cancel (secondary) and the action (destructive) are the generated Buttons. On a phone the footer stacks them full width, the action above and Cancel at the bottom, which is the web spec's "at the bottom on mobile". Its enter and exit are in decision 6.

## Vocabulary: the smallest addition

The 2026-11-08 design flags "the generator grows into a second compiler" as a risk. The rule here: **the runtime owns layering, placement, queues, gestures and motion; the spec describes only the visible surface and one marker that says it is presented.** Additions:

1. **One behavior key, `present`.** It marks a component whose root is a surface shown on a layer, and carries only data the generator needs to wire the public API:

```json
"behavior": {
  "present": {
    "layer": "sheet",
    "prop": "open",
    "default": "defaultOpen",
    "event": "onOpenChange",
    "dismissOnScrim": true,
    "swipe": "swipeToDismiss"
  }
}
```

   - `layer` is a closed set: `sheet` (bottom edge) and `dialog` (centered). `toast` is **not** a `present` layer: a toast is shown through the toaster's queue, not through an `open` prop, and its public API is handwritten runtime. The generated `WerewolfToast` is only a surface (no behavior key).
   - `prop`, `default`, `event` follow `toggle` and `select`: the checks require a boolean prop, an optional default prop and a function event with a boolean parameter, and an unknown layer or a prop that does not exist fails `WW_NATIVE_SPEC`.
   - `dismissOnScrim` and `swipe` are optional: `swipe` names the boolean prop that turns the drag on. AlertDialog sets `dismissOnScrim: false` and no `swipe`.
   - The generator output is a public view that takes `isPresented` (Swift `Binding<Bool>`, Kotlin `open` / `onOpenChange`), `title` and the content closures, and hands the generated surface to the runtime presenter (`werewolfPresent(...)` on iOS, `WerewolfPresent(...)` on Android). The emitted code never builds a gesture, a scrim or an animation itself.
2. **Role activation:** `margin-bottom` goes from `native: skip` to the existing `margin` role (decision 9). No new role, no new kind.
3. **No new `kind`.** The handle is a `shape` (`rect`) with `radius-full`, `size-element-xl` by `spacing-xs`, `color-border-strong`; the dialog and sheet frames are `box`es; the toaster's icons use the existing `icon` kind with glyph names the runtime already has plus `x` for Dismiss (one new glyph, replaceable like the others; `xmark` on iOS, a stroked path on Android).
4. **Runtime files** (new, handwritten, seed independent, listed in `runtime()`): `WerewolfLayers.swift` / `WerewolfLayers.kt` (host, layer ordering, scrim, drag, back, modal accessibility, detents, motion table, bottom inset), `WerewolfToaster.swift` / `WerewolfToaster.kt` (queue and timers). They import only `SwiftUI` and, on Android, `androidx.compose.ui`, `foundation`, `animation`, `runtime` (and `androidx.activity.compose` only if open question 3 is answered yes).

Everything else (stack spread, hover pause, `F8`, `position`, `maxVisible`) is a runtime parameter or a deferred prop, never a binding or a behavior.

## Interfaces this addendum produces

Names later tasks use. They follow the naming rules of the 2026-11-08 design (`Werewolf` prefix, camelCase tokens, `onX` events).

| Piece | iOS | Android |
| --- | --- | --- |
| Presentation kind | behavior `present`, `layer`: `sheet`, `dialog` | same spec; Kotlin `WerewolfLayer.Sheet`, `WerewolfLayer.Dialog` |
| Layer host (mounted by the root) | `WerewolfLayerHost` inside `WerewolfRoot` | `WerewolfLayerHost` inside `WerewolfTheme` |
| Present helper (used by generated code) | `View.werewolfPresent(_ isPresented: Binding<Bool>, layer: WerewolfLayer, title: String, onDismiss:…) { surface }` | `@Composable WerewolfPresent(open, layer, title, onDismissRequest) { surface }` |
| Detent | `WerewolfDetent`: `.sm`, `.lg`, `.full` | `WerewolfDetent.Sm`, `.Lg`, `.Full` |
| Motion table | `WerewolfLayerMotion` (enter, exit, durations and easings from `WerewolfTokens`) | same |
| Toast host | `WerewolfToaster`, `@Environment(\.werewolfToaster)` | `WerewolfToaster`, `LocalWerewolfToaster` |
| Bottom inset | `EnvironmentValues.werewolfBottomInset: CGFloat`, `View.werewolfBottomInset(_:)` | `LocalWerewolfBottomInset: ProvidableCompositionLocal<Dp>` |
| Inset reporter (used by BottomNav) | `WerewolfBottomInsetKey` (a `PreferenceKey`) read by the host | `LocalWerewolfBottomInsetReporter` |

Generated components: `WerewolfSheet`, `WerewolfAlertDialog`, `WerewolfToast` (surface), `WerewolfBottomNav`, `WerewolfSelect`, `WerewolfList`.

## Reference table of what each component keeps and drops on native

| Component | Generated natively | Deferred or web only |
| --- | --- | --- |
| Sheet | `size` `sm`, `lg`, `full`, `open`/`isPresented`, `onOpenChange`, title, description, footer, handle, `swipeToDismiss`, `handleLabel`, scrim tap | `side` other than `bottom`, `size` `md`, `showCloseButton` (the handle, the scrim and back close it, and a footer Cancel is advised) |
| AlertDialog | `size`, `isPresented`, title, required description, Cancel and action, media | `trigger`, `asChild`; scrim tap and corner close are absent by design |
| Toast | Surface, `variant`, `title`, `description`, `action`, `dismissible`, `duration`, queue, `maxVisible` (toaster) | `position` other than `bottom-center`, hover spread, `F8`, `open`/`onOpenChange` on a free-standing Toast |
| BottomNav | Capsule, items, `activeIcon`, `count`, `showLabels`, `label`, `countLabel`, indicator motion, `werewolfBottomInset` report | `href`, `asChild`, `onClick`, router `value` coupling (replaced by `selectedValue`/`onSelect`) |
| Select | Trigger, `size`, `invalid`, `disabled`, `placeholder`, `leadingIcon`, `value`, `onValueChange`, `sheetTitle`, options in a Sheet list | `position`, `side`, `align`, `sideOffset`, `name`, `required`, `dir`, typeahead |

## Testing

The strategy of the 2026-11-08 design holds: nothing here needs Xcode, Gradle, an emulator or the network in `npm test`.

1. **Spec and vocabulary.** `present` validates (each `layer`, optional keys, an unknown `layer`, a missing event, a non-boolean `prop`, `layer: "toast"` all fail with `WW_NATIVE_SPEC`); `margin-bottom` is `role: margin` with no `native`, and only BottomNav binds it.
2. **Goldens and structural lint** for Sheet, AlertDialog, Toast, BottomNav and Select, both platforms; the existing output rules (no hardcoded color, no stray numeric literal, balanced braces, header, no em dash).
3. **Token binding checks** (native twin of `button.test.tsx`): each expected token appears as its camelCase reference in the branch of its variant and state, including `radiusPage` on the top corners for `sm` and `lg` and not on `full`, `shadowHigh`, `colorOverlayScrim` only in the runtime host, `sizePanelLg` / `sizePanelMd` in AlertDialog.
4. **Equivalence tests against the web** (the pattern of `switch-equivalence.test.mjs`): the detent fractions equal the caps in `sheet.tsx`; the swipe thresholds equal the numbers in `sheet.spec.json`'s `swipeToDismiss` text; the dialog scale and each exit duration equal what `tailwind.mjs` writes for `animate-exit-*`; the enter durations equal the `transition` classes of `dialog.tsx`, `sheet.tsx` and `toast.tsx`.
5. **Runtime tests** (`native-runtime.test.mjs` style): the layer runtime files exist for both platforms; public names are present (`WerewolfLayerHost`, `werewolfPresent`, `WerewolfDetent`, `WerewolfToaster`, `werewolfBottomInset`, `LocalWerewolfBottomInset`); every motion reads `WerewolfMotion.reduced` / `rememberReduceMotion()`; no import of a Compose component library; layer order is `sheet` < `dialog` < `toast`; the inset default is zero.
6. **Determinism and output checks** as for every component.
7. **Manual gate** (by hand on Joey's machine, added to `docs/release.md`'s native checklist): VoiceOver and TalkBack on a Sheet (modal, name, focus, close), AlertDialog (focus on Cancel), Toast (announced, not focused) and BottomNav; keyboard up with a field in a Sheet; Android back with and without predictive back; reduce motion on and off; both modes; a Toast above BottomNav; a Toast above an open Sheet; the Sheet drag on a physical device. The 2026-11-08 limit stands: no one on the machine that writes the generator has a toolchain, so none of this is verified by the PR that adds the code.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| A runtime host loses system sheet feel (physics, iPad adaptation, free modality) | Native screens feel less native | Rebuild the spec thresholds, the escape action and back; manual device checklist; open question 1; a later `system` presentation can sit behind the same `present` key without a spec change |
| Android back and predictive back need a dependency outside the four allowed artifacts | Policy exception | Open question 3; v1 works without progress-following |
| Modal accessibility is rebuilt by hand | Wrong focus or leaks behind the layer | One implementation in the runtime, a manual TalkBack and VoiceOver gate before the release that ships it |
| Hiding the content behind a layer from accessibility depends on the BOM version | Older BOMs show duplicate content to TalkBack | `clearAndSetSemantics` fallback; baseline recorded in the component's native notes |
| No backdrop blur on BottomNav | Flatter than the web | The fill is solved to be legible alone; open question 4 |
| Behavior constants (25%, 80, 500, 0.95) live in the runtime | Drift from the web | Equivalence tests (testing item 4) |
| `present` grows into a layer language | Second compiler | Two layers only, no placement or gesture keys, Toast excluded on purpose |

## Open questions for Joey

1. **Runtime layer host, or system presentation on iOS?** Picked here: the host on both platforms. The cost is losing system sheet physics and iPad adaptation. *Recommendation:* the host; try it on a phone and decide again only if the drag feels wrong. If not, a hybrid (system `.sheet` on iOS only, host on Android) keeps the look but breaks stacking and reduce-motion parity.
2. **Reduce motion shows the end state at once on native, stricter than the web's fade.** Instruction followed as written. *Recommendation:* keep it; it is the platform's own meaning of the setting.
3. **A back handler needs `androidx.activity:activity-compose` (Apache-2.0) beside the four allowed artifacts.** Every Compose app already has it. *Recommendation:* allow it for `BackHandler` only, record it in the dependency policy, and list it in each Android install hint; without it Sheet and AlertDialog cannot close on the back button before the screen behind does.
4. **Backdrop blur under BottomNav on iOS.** v1 uses the token fill alone. *Recommendation:* no blur until he has looked at it on a device; adding a system material later changes the solved contrast and needs a check.
5. **`size` `md` is not generated for a native Sheet; the native default is `lg`.** *Recommendation:* accept; it matches the three jobs of DESIGN.md 9.9 and hugging makes the half step invisible.
6. **Sheet and AlertDialog cover the bottom bar; only Toast avoids it.** The brief listed the contract for Toast and Sheet. *Recommendation:* keep modals above the bar (as on the web); the value stays available for a non-modal bottom surface later. Say if he wants modal Sheets to stop above the bar.
7. **Toast positions: `bottom-center` only in v1.** *Recommendation:* accept; add `top-center` only if a screen needs it.
8. **The List component** (separate design) owns the row rules Select needs: heights, check indicator, groups. *Recommendation:* write List's addendum next, before Select starts.
9. **Dialog** (non-alert) joins the `dialog` layer later. *Recommendation:* include it in this wave's second commit set, since it only differs by scrim tap and a close button.

## Suggested order of work

None of this starts before Joey answers. In order, each its own commit: (a) the `present` vocabulary and the `margin` role activation, with their tests; (b) the layer runtime (host, motion table, detents, inset) for both platforms, with equivalence tests; (c) Sheet; (d) AlertDialog; (e) Toast and the toaster; (f) BottomNav; (g) List (its own addendum); (h) Select. The wave-C line in the 2026-11-08 plan stays accurate: it needed this addendum first.

## What this changes in the repository

Only `docs/specs/2026-11-16-native-overlays-design.md` and an entry in `docs/DECISIONS.md` in this PR. The later work touches `components/binding-properties.json`, the schema (`behavior.present`), `packages/core/src/native/` (check, emit, runtime), the five specs and their docs pages, `docs/release.md` and `docs/cli.md`.
