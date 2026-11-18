# Native layered surfaces (wave C): addendum

Date: 2026-11-16. Status: addendum proposed; Joey answered the questions on 2026-11-16 (a second round the same day closed Dialog and glass) (see [Joey's answers](#joeys-answers-2026-11-16)) and this version follows them; still pending review. Nothing here is built; this PR changes docs only. Checked against `origin/main` at `8acc11f`. Extends [docs/specs/2026-11-08-native-codegen-design.md](2026-11-08-native-codegen-design.md) ("Motion", "Dependency policy") and answers task 2.8, wave C, of [docs/plans/2026-11-08-native-codegen-plan.md](../plans/2026-11-08-native-codegen-plan.md): "starts with a spec addendum for Joey".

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

## Joey's answers (2026-11-16)

These replace the first draft's recommendations where they differ. Sections below are written to match them.

| # | Question | Answer |
| --- | --- | --- |
| 1 | iOS presentation | System `.sheet` with detents. Do not rebuild it: it has the swipe, VoiceOver and survives iOS updates. |
| 2 | Reduce motion | Same as the web, not stricter: movement is dropped and the fade stays; closing layers only fade (DESIGN.md 11). |
| 3 | `activity-compose` | Allowed, for the overlay layers only (sheet, dialog, menu). Without it the back button cannot close the open layer, which is a real bug. Apache-2.0 like the four artifacts. |
| 4 | Blur under BottomNav | Yes. BottomNav is a floating layer, so glass is allowed (rule 20, two glass layers at most). With Reduce Transparency on it becomes a solid fill, the web fallback. |
| 5 | `md` and the native default size | Native keeps the web prop defaults (the Switch `lg` from #407 is the example). `md` is generated; the larger touch heights are already in the tokens, so no separate native default. |
| 6 | Modals over the bottom bar | Yes, Sheet and dialog cover everything including the bottom bar. |
| 7 | Toast position | Bottom center on phones, above BottomNav and the safe area. Corners are for wide screens. |
| 8 | List | Its addendum is next, because many Pro screens depend on List. |
| 9 | Dialog | OK with the proposal: Dialog joins the `dialog` layer right after AlertDialog, in the same wave. |
| 10 | Glass limit | Other components will use glass, so rule 20's limit of two layers can be loosened. Limit set for now to **5 glass layers** on a screen (Joey, 2026-11-16, temporary). |
| 11 | Android glass | Android is also going to glass: several Android makers are bringing this look into their system UI. Backdrop blur on Android is no longer deferred; it needs a spike ([decision 9](#9-bottomnav-glass-surface-and-motion-on-native)). |

## Decisions

Each decision names the option picked and why. Where Joey's answer changed the first draft it says so.

### 1. Presentation: the system sheet on iOS, a runtime layer on Android

Joey's answer 1 reverses the first draft, which proposed one runtime host on both platforms.

| Surface | iOS | Android |
| --- | --- | --- |
| Sheet | **System `.sheet`** with `presentationDetents` (iOS 16) | **Runtime layer** drawn by `WerewolfLayerHost`, because `compose.ui` and `compose.foundation` have no bottom sheet without a component library |
| AlertDialog | Runtime layer (a centered, token-drawn card; the system alert cannot carry the Werewolf look) | Runtime layer |
| Toast | Runtime layer (the toaster) | Runtime layer (the toaster) |

Why the system sheet on iOS: it provides drag physics, the swipe, VoiceOver modality, keyboard handling and rotation, and it keeps working when iOS changes. Rebuilding it would be code to maintain against every OS release. Android has no equivalent without a library, so the runtime draws it and uses `activity-compose` for back (decision 3).

**How the Werewolf surface, scrim and radius are drawn:**

- **iOS Sheet.** The generated surface fills the sheet's content and sets `presentationBackground` to `color-background-raised` and `presentationCornerRadius` to `radius-page` (both iOS 16.4; on 16.0 to 16.3 the system corners show and the fill still reaches them, listed in the component's native notes). `presentationDragIndicator` is `.hidden` and the generated handle part is drawn instead, so it uses `color-border-strong`. The **scrim is the system's dimming**: `color-overlay-scrim` cannot be applied to a system sheet. This is a known difference from the web, shown in the props panel "Different on iOS".
- **Android Sheet and both platforms' AlertDialog.** The host draws the scrim as a full-bleed fill of `colorOverlayScrim` (tappable when dismissible, with an accessibility action named by `dismissLabel`, default `Close`) and places the generated surface: bottom-anchored full width for a Sheet, centered with a maximum width for an AlertDialog (`size-panel-lg` for `md`, `size-panel-md` for `sm`, never wider than the screen minus `spacing-lg` on each side, DESIGN.md 9.9).
- The generated surface draws its own fill (`color-background-raised`), 1px border (`color-border`, only on the edge that faces the content), `shadow-high`, padding `spacing-xl`, gap `spacing-lg` and corners: top corners `radius-page` for a bottom Sheet of size `sm`, `md` and `lg` and none for `full`; all four for an AlertDialog. These are bindings the generator already handles (roles `fill`, `stroke`, `strokeWidth`, `corner`, `elevation`, `inset`, `gap`). On the iOS system sheet the shadow and border are the system's, so those bindings are skipped there and listed in the native notes.
- The bottom safe area is added to the surface's own `spacing-xl` bottom padding, the native twin of `pb-[calc(var(--spacing-xl)+var(--spacing-safe-bottom))]`. On the iOS system sheet the platform already supplies it.

**Layering consequence, and how it is handled.** A system sheet is its own presentation, so a layer in the root host would draw behind it. Rule: `werewolfPresent` mounts a nested `WerewolfLayerHost` inside every system sheet, and AlertDialog and Toast calls from inside the sheet go to the **innermost host**. The toast then appears inside the sheet's bounds (above its bottom padding) while it is open, and in the root host after it closes. This keeps one rule on both platforms: sheet, then dialog, then toast. It is the one place the system sheet costs us fidelity, and the manual gate covers it.

### 2. Detents `sm`, `md`, `lg`, `full`

Joey's answer 5: the native prop defaults are the web's, so the four web sizes are all generated and the default stays `md`. The larger touch heights are already in `size-element-*`, so there is no second native default.

The web sizes for a bottom Sheet are maximum heights: the sheet hugs its content up to the cap, then scrolls.

| Size | Cap | iOS detent | Android |
| --- | --- | --- | --- |
| `sm` | one third of the host | `.height(min(content, cap))`, where the cap is `.fraction(1/3)` of the container | content height up to the cap |
| `md` (default) | one half | same, cap `.fraction(1/2)` | same |
| `lg` | three quarters | same, cap `.fraction(3/4)` | same |
| `full` | the host height, no corners | `.large`, corner radius zero | the host height |

- On iOS 16 a custom height detent needs the content height measured (`GeometryReader` or a preference) and the sheet re-sized when it changes; the generated surface does that once in the presenter, so every Sheet hugs. Detent fractions are held in one named table in the runtime (`WerewolfDetent`) and a test compares them with the caps in `sheet.tsx`.
- No resting snap points or expand gesture in v1: one height per Sheet. The system's own drag-to-expand is switched off by offering one detent.
- Only the bottom edge exists natively. `top`, `left` and `right` stay web only, listed as deferred; DESIGN.md 9.9 already turns the Sidebar sheet and a right form Sheet into bottom Sheets on phones.

### 3. Dismissal

| Gesture | Sheet | AlertDialog | Toast |
| --- | --- | --- | --- |
| Swipe down | Yes when `swipeToDismiss` (default true). iOS: the system's. Android: the runtime's | No | Down, toward the edge |
| Scrim tap | Yes when `dismissOnScrim` (default true; iOS: tap outside the system sheet) | **No** (as on the web) | Not a scrim |
| Android back, predictive back | Closes the topmost layer | Cancels | Never handled |
| Escape (VoiceOver two-finger scrub), TalkBack dismiss action | Closes | Cancels | Dismisses the focused toast |
| Close button | `showCloseButton` deferred natively; the drag handle is the visible affordance | None | `dismissible` Dismiss button, kept |

On Android the runtime applies the spec's own swipe thresholds: release closes when the drag passes 25 percent of the sheet height or 80dp, or the release speed is at least 500dp/s (0.5 px/ms) downward; otherwise it snaps back over `durationMedium` with `easeStandard`. Dragging up is resisted and never grows the sheet, and the scrim fades with the offset. These are behavior constants held once in the runtime (`WerewolfSheetDismiss`) and a test compares them with `sheet.spec.json`'s `swipeToDismiss` text. iOS uses the system's thresholds; `swipeToDismiss = false` becomes `.interactiveDismissDisabled()`.

**Android back (Joey's answer 3).** Allowed: `androidx.activity:activity-compose` (Apache-2.0), used only by the overlay layers (Sheet, AlertDialog and later Dialog, Popover and menu layers) through `BackHandler`, and `PredictiveBackHandler` when the app opts in. The topmost dismissible layer consumes back, so the open layer closes before the screen behind it; an AlertDialog consumes it as Cancel. Nothing else generated may import it, and a runtime test enforces both. The dependency is recorded in the dependency policy and the `init --platform android` hint (Apache-2.0 check named in the PR body that adds it). Predictive back needs `android:enableOnBackInvokedCallback="true"`, which the hint prints and never edits. In v1 the sheet does not follow the predictive gesture's progress; it plays its normal exit on commit, and progress-following is deferred.

### 4. Modal accessibility

A Sheet and an AlertDialog are modal and named.

| Need | iOS | Android |
| --- | --- | --- |
| Modal | Sheet: the system sheet is modal for VoiceOver already. AlertDialog (runtime layer): `.accessibilityAddTraits(.isModal)` on the surface and `.accessibilityHidden(true)` on the content behind | The content behind gets `hideFromAccessibility` semantics where the BOM offers it, else `clearAndSetSemantics {}`; the surface is a traversal group with `paneTitle` |
| Name | `.accessibilityLabel(title)` on the surface; AlertDialog also exposes the description | `semantics { paneTitle = title }` |
| Focus on open | `@AccessibilityFocusState` to the title (Sheet) or to Cancel (AlertDialog, as the web) | `FocusRequester` on the title or Cancel |
| Close | System gestures, `.accessibilityAction(.escape)` on runtime layers, a named scrim action | `semantics { dismiss { } }` and a named scrim action |
| Return | Focus returns to the opener (the host remembers it) | Same |

- The title is required: a Sheet or AlertDialog without `title` does not compile, like an `iconOnly` Button without a label. `description` is required on AlertDialog.
- The drag handle is one accessibility element named by `handleLabel` (default `Close`) that closes the sheet, so the swipe is never the only way.
- Keyboard rows in the spec are not generated; a hardware Escape closes through the same dismissal path.

### 5. Keyboard avoidance (Sheet with fields)

- iOS: the system sheet moves with the keyboard and measures the cap with it up; the focused field scrolls into view in the sheet body.
- Android: the host reads `WindowInsets.ime` and pads the surface's bottom by it; the app must resize for insets (`enableEdgeToEdge`, or `windowSoftInputMode="adjustResize"` on older setups), which the init hint states. The keyboard inset replaces, not adds to, the bottom safe area while it is up.
- Dragging a Sheet down while a field is focused first dismisses the keyboard.

### 6. Motion mapping: `ease-enter`, `ease-exit` and exit durations

The 2026-11-08 design left this table to wave C. The tokens are all native outputs already (`easeEnter`, `easeExit`, `durationFast`, `durationMedium`, `durationSlow`); what is new is the mapping, held in one runtime table (`WerewolfLayerMotion`) so no component repeats it. It applies to the runtime layers: the Android Sheet, AlertDialog on both platforms and Toast on both. The iOS system sheet animates itself (`presentationDetents` has no timing hook), a difference listed in the native notes.

| Layer | Enter | Exit |
| --- | --- | --- |
| Scrim (runtime layers) | Fade in, `durationSlow`, `easeEnter` | Fade out, `durationFast`, `easeExit` (`animate-exit-fade`) |
| Android Sheet surface | Rises from below its own height with a fade, `durationSlow`, `easeEnter` | Slides down its own height and fades, `durationMedium`, `easeExit` (`animate-exit-slide-bottom`) |
| AlertDialog surface | Scale 0.95 to 1 and fade, `durationSlow`, `easeEnter` | Scale to 0.95 and fade, `durationFast`, `easeExit` (`animate-exit-scale`) |
| Toast | Rises from below the edge and fades, `durationMedium`, `easeEnter` | Slides down toward the edge and fades, `durationMedium`, `easeExit` (`animate-exit-slide-bottom`) |
| Snap back after an aborted drag (Android) | `durationMedium`, `easeStandard` | None |

- A layer stays mounted while its exit runs, then is removed (the native twin of `data-[state=closed]:animate-exit-*`).
- The 0.95 is the web keyframe's own number, one named constant (`WerewolfLayerMotion.dialogScale`). A test reads `packages/tokens/src/tailwind.mjs` and fails if the web value or any exit duration changes (the `switch-equivalence.test.mjs` pattern).
- The mapping is a runtime helper because the vocabulary has no `starting` or `exit` concept, and adding one is the first step to the second compiler the 2026-11-08 design warns about.

### 7. Reduce motion

Joey's answer 2: **the same as the web.** With the system setting on (`WerewolfMotion.reduced` on iOS, `rememberReduceMotion()` on Android), the runtime layers drop movement and scale and keep the fade: a Sheet surface, Toast and AlertDialog enter with `opacity` only, and closing layers **only fade** (DESIGN.md 11: `animate-exit-*` become `animate-exit-fade`). Durations and easings stay (`durationFast` for an exit). A drag still follows the finger; the snap back and the dismiss become fades. The stack of Toasts changes without moving. The iOS system sheet follows the system's own reduce-motion behavior. This keeps native and web in step and replaces the first draft's "end state at once".

### 8. Toast: placement above `werewolfBottomInset`, and its queue

**The inset contract.**

| Platform | Name | Type | Default |
| --- | --- | --- | --- |
| iOS | `EnvironmentValues.werewolfBottomInset` | `CGFloat` (points) | `0` |
| Android | `LocalWerewolfBottomInset` | `compositionLocalOf<Dp>` | `0.dp` |

Meaning: the height, measured from the bottom edge of the **safe area**, that an app shell's own bottom chrome occupies, for example a bottom navigation bar and its gap. The platform safe area is always added by the host; the contract is only for what sits above it.

- The shell sets it. In the common case it does not need to: the generated `WerewolfBottomNav` reports the height it occupies (its capsule plus its bottom gap) to the host, which exposes it through the same value. An app with its own bar sets the value itself: `.environment(\.werewolfBottomInset, 56)` on iOS, `CompositionLocalProvider(LocalWerewolfBottomInset provides 56.dp)` on Android. An explicit value wins over a reported one.
- **Toast** sits at its bottom-center position `spacing-lg` above the safe area **plus** `werewolfBottomInset`, so it never covers the navigation bar.
- **Sheet and AlertDialog do not consume it (Joey's answer 6).** They are modal and cover everything including the bottom bar, as on the web (`z-overlay` above `z-sticky`) and as both platforms do. The brief listed the contract for "Toast and Sheet"; the Sheet reads it in no v1 case, and the value stays general so a non-modal bottom surface can adopt it later.
- It is read when the layer is placed and again on change (the bar can hide or resize, for example when the keyboard opens), and the Toast animates to its new position with `durationMedium` and `easeStandard` (instant under reduce motion).

**Placement (Joey's answer 7).** On phones the Toast is bottom center, above BottomNav and the safe area. The other five positions (corners, `top-center`) are listed in `native.deferred`; the corner positions fit wide screens and wait for them. Width is the screen up to `size-panel-md`, centered, `spacing-lg` from the sides.

**Queue (runtime, not generated).** `WerewolfToaster` is the one host for toasts; the app calls `toaster.show(...)` (Swift: `@Environment(\.werewolfToaster)`; Kotlin: `LocalWerewolfToaster.current`). Rules, taken from the web spec:

- Maximum `maxVisible` (default 3) shown at once; the rest wait in order and appear as a visible one closes. Same `id` updates the toast in place instead of adding one.
- Stacked: the newest in front, each older one 5 percent smaller and peeking out by `spacing-sm`, the same as the web stack. Spreading on hover or focus has no touch equivalent; the stack spreads while a toast is being swiped or when VoiceOver or TalkBack focus is inside it.
- `duration` (default 4000ms, `0` keeps it) counts down only while the app is in the foreground and no toast is being touched or focused by assistive technology.
- Every toast is announced politely (iOS `UIAccessibility.post(.announcement)`, Android `liveRegion = Polite`) and never takes focus. A toast with an action carries `altText`, as on the web, and a longer default duration.
- The generated `WerewolfToast` is the visible surface (variant icon, title, description, one action, Dismiss) from the spec's `structure`; it is drawn by the toaster, not placed by the app.

### 9. BottomNav: glass surface and motion on native

**Surface (Joey's answer 4).** The web capsule is `material-thin`: `color-background-material-thin`, backdrop blur, saturation, `color-border-material-edge` and `shadow-med`, on `radius-full`. BottomNav is a floating layer, so glass is allowed (rule 20: floating layers only, never on the page, cards or list rows; the limit is 5 glass layers for now, up from two; DESIGN.md rule 20 still says two until its own PR changes it). Natively:

- **iOS:** the token fill over a system thin-material background (the thin level, matching `material-thin`), with the token edge and `shadow-med`. The token alpha was solved against pure black and pure white with no help from blur (DESIGN.md 5.8); a system material only moves the backdrop toward mid-tones between those extremes, so the contrast guarantee should hold. The manual gate confirms it on a device, in both modes.
- **Reduce Transparency on** (`accessibilityReduceTransparency` on iOS; Android has no such system setting, so it relies on the API level check and an app-level `reduceTransparency` option on the theme): the capsule becomes the solid `color-background-surface`, the web fallback, with no blur and no highlight edge, exactly as the web's `@supports not` and `prefers-reduced-transparency` rule.
- **Android (Joey's answer 11): glass too.** Joey's direction is glass on Android as well, since several Android makers already bring it into their system UI, so the first draft's "no blur, deferred" is withdrawn. `Modifier.blur` blurs an element's own content, not what is behind it, so the runtime builds the backdrop effect from `compose.ui` alone: the layer host records the screen content into a `GraphicsLayer` (Compose 1.7 or later), and a runtime modifier, `Modifier.werewolfBackdropBlur(level)`, draws that layer again behind the glass, clipped to the glass shape, with a blur `RenderEffect` of `blur-material-thin` and the `saturate-material-*` factor as a color filter, under the token fill and edge. `RenderEffect` needs Android 12 (API 31); on API 24 to 30 the capsule is the solid fallback (`color-background-surface`), the same fallback the web uses without backdrop blur. The cost is drawing the content twice behind each glass element, which is why glass stays on floating layers. This is the spec's plan, not a verified fact: a spike on a device (API 31 and 24, scrolling content under the bar, both modes, frame time) comes before any generated code, and the result goes back to Joey. If the spike fails, Android falls back to the token fill and this answer is raised again.
- `filter-blur` stays `native: skip` in the spec; blur is part of the generated BottomNav's platform helper, not a binding.
- The capsule's gap above the safe area (`margin-bottom: spacing-sm`) is today `native: skip` in `binding-properties.json`. This addendum **activates the existing `margin` role** for `margin-bottom` so the generated BottomNav owns its gap: the emitter writes an outer bottom padding on the root, outside the background. This is the only binding-vocabulary change (no new role); nothing else binds `margin-bottom`, so a test pins that.
- BottomNav reports its occupied height to the host for `werewolfBottomInset`: the capsule height plus the gap, measured, not computed from tokens.

**Items and motion.** Items keep their bindings (`size-element-xl` minimum height, `color-icon-*`, selected `color-accent-muted`, the filled `activeIcon`). Pressed is the existing overlay and press scale through the reduce-motion helper. The selection indicator is one pill that slides between equal-width items over `durationMedium` and `easeStandard` (the spec's `indicator`), moved by an animated offset; under reduce motion it jumps. The count badge keeps the AGENTS.md exception (solid `color-danger`, `color-text-on-danger`, `radius-full`). Navigation is `selectedValue` plus `onSelect`, controlled only; BottomNav never navigates by itself (as `value` on the web). `showLabels` and `countLabel` map to props. Accessibility: a container named by `label` holding one button per destination, the current one with the selected trait (`.isSelected` on iOS, `selected = true` on Android), which is the native reading of `aria-current="page"`. They are not exposed as tabs, because the web spec says they are links and not tabs. `asChild` and `href` are web only.

BottomNav is not a layer: it is a normal view the app places at the bottom of its shell.

**Note, 2026-11-16 (Joey):** the Android blur spike has not run on a device, so Android ships the solid `color-background-surface` fill for now and moves to glass in a later PR once the spike passes. iOS ships glass as described, with the solid fill under Reduce Transparency. The spec lists this as `native.deferred.effects: ["android:glass"]`.

### 10. Select: options open in a bottom Sheet built on a List

- The Select trigger is generated from its spec like Input (same fill, border, sizes, `invalid`, `disabled`, `placeholder`, `leadingIcon`, chevron from `WerewolfIcons.chevronDown`). Activating it presents a **bottom Sheet** whose body is a `WerewolfList`.
- **Sheet size:** `sm`, the "Short choice (sort, pick one)" row of DESIGN.md 9.9. The Sheet hugs its content, so a short list is short; a list taller than a third scrolls inside it (no search field in v1). A long list may ask for `lg` through a native-only `sheetSize` prop (default `sm`).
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
4. **Runtime files** (new, handwritten, seed independent, listed in `runtime()`): `WerewolfLayers.swift` / `WerewolfLayers.kt` (host, layer ordering, scrim, Android drag, back, modal accessibility for runtime layers, detents, motion table, bottom inset; on iOS also the system-sheet presenter and the nested host), `WerewolfToaster.swift` / `WerewolfToaster.kt` (queue and timers). They import `SwiftUI` and, on Android, `androidx.compose.ui`, `foundation`, `animation`, `runtime`, plus `androidx.activity.compose` in the layer runtime only (Joey's answer 3).

Everything else (stack spread, hover pause, `F8`, `position`, `maxVisible`) is a runtime parameter or a deferred prop, never a binding or a behavior.

## Interfaces this addendum produces

Names later tasks use. They follow the naming rules of the 2026-11-08 design (`Werewolf` prefix, camelCase tokens, `onX` events).

| Piece | iOS | Android |
| --- | --- | --- |
| Presentation kind | behavior `present`, `layer`: `sheet`, `dialog` | same spec; Kotlin `WerewolfLayer.Sheet`, `WerewolfLayer.Dialog` |
| Layer host (mounted by the root; on iOS also nested in every system sheet) | `WerewolfLayerHost` inside `WerewolfRoot` | `WerewolfLayerHost` inside `WerewolfTheme` |
| Present helper (used by generated code) | `View.werewolfPresent(_ isPresented: Binding<Bool>, layer: WerewolfLayer, title: String, onDismiss:…) { surface }` | `@Composable WerewolfPresent(open, layer, title, onDismissRequest) { surface }` |
| Detent | `WerewolfDetent`: `.sm`, `.md`, `.lg`, `.full` | `WerewolfDetent.Sm`, `.Md`, `.Lg`, `.Full` |
| Motion table | `WerewolfLayerMotion` (enter, exit, durations and easings from `WerewolfTokens`) | same |
| Toast host | `WerewolfToaster`, `@Environment(\.werewolfToaster)` | `WerewolfToaster`, `LocalWerewolfToaster` |
| Bottom inset | `EnvironmentValues.werewolfBottomInset: CGFloat`, `View.werewolfBottomInset(_:)` | `LocalWerewolfBottomInset: ProvidableCompositionLocal<Dp>` |
| Inset reporter (used by BottomNav) | `WerewolfBottomInsetKey` (a `PreferenceKey`) read by the host | `LocalWerewolfBottomInsetReporter` |

Generated components: `WerewolfSheet`, `WerewolfAlertDialog`, `WerewolfToast` (surface), `WerewolfBottomNav`, `WerewolfSelect`, `WerewolfList`.

## Reference table of what each component keeps and drops on native

| Component | Generated natively | Deferred or web only |
| --- | --- | --- |
| Sheet | `size` `sm`, `md`, `lg`, `full`, `open`/`isPresented`, `onOpenChange`, title, description, footer, handle, `swipeToDismiss`, `handleLabel`, scrim tap | `side` other than `bottom`, `showCloseButton` (the handle, the scrim and back close it, and a footer Cancel is advised) |
| AlertDialog | `size`, `isPresented`, title, required description, Cancel and action, media | `trigger`, `asChild`; scrim tap and corner close are absent by design |
| Toast | Surface, `variant`, `title`, `description`, `action`, `dismissible`, `duration`, queue, `maxVisible` (toaster), bottom center | `position` other than bottom center, hover spread, `F8`, `open`/`onOpenChange` on a free-standing Toast |
| BottomNav | Capsule, items, `activeIcon`, `count`, `showLabels`, `label`, `countLabel`, indicator motion, `werewolfBottomInset` report | `href`, `asChild`, `onClick`, router `value` coupling (replaced by `selectedValue`/`onSelect`) |
| Select | Trigger, `size`, `invalid`, `disabled`, `placeholder`, `leadingIcon`, `value`, `onValueChange`, `sheetTitle`, options in a Sheet list | `position`, `side`, `align`, `sideOffset`, `name`, `required`, `dir`, typeahead |

## Testing

The strategy of the 2026-11-08 design holds: nothing here needs Xcode, Gradle, an emulator or the network in `npm test`.

1. **Spec and vocabulary.** `present` validates (each `layer`, optional keys, an unknown `layer`, a missing event, a non-boolean `prop`, `layer: "toast"` all fail with `WW_NATIVE_SPEC`); `margin-bottom` is `role: margin` with no `native`, and only BottomNav binds it.
2. **Goldens and structural lint** for Sheet, AlertDialog, Toast, BottomNav and Select, both platforms; the existing output rules (no hardcoded color, no stray numeric literal, balanced braces, header, no em dash).
3. **Token binding checks** (native twin of `button.test.tsx`): each expected token appears as its camelCase reference in the branch of its variant and state, including `radiusPage` on the top corners for `sm`, `md` and `lg` and not on `full`, `shadowHigh`, `colorOverlayScrim` only in the runtime host, `sizePanelLg` / `sizePanelMd` in AlertDialog, and the `margin-bottom` gap and the Reduce Transparency solid fallback in BottomNav.
4. **Equivalence tests against the web** (the pattern of `switch-equivalence.test.mjs`): the detent fractions equal the caps in `sheet.tsx`; the Android swipe thresholds equal the numbers in `sheet.spec.json`'s `swipeToDismiss` text; the dialog scale and each exit duration equal what `tailwind.mjs` writes for `animate-exit-*`; the enter durations equal the `transition` classes of `dialog.tsx`, `sheet.tsx` and `toast.tsx`; reduce motion leaves only a fade.
5. **Runtime tests** (`native-runtime.test.mjs` style): the layer runtime files exist for both platforms; public names are present (`WerewolfLayerHost`, `werewolfPresent`, `WerewolfDetent`, `WerewolfToaster`, `werewolfBottomInset`, `LocalWerewolfBottomInset`); every motion reads `WerewolfMotion.reduced` / `rememberReduceMotion()` and reduces to a fade; no import of a Compose component library; `androidx.activity.compose` appears only in the layer runtime file and nowhere in generated components; layer order is sheet, dialog, toast; the inset default is zero; the iOS Sheet uses `presentationDetents`, `presentationBackground` and `presentationCornerRadius` behind `#available`.
6. **Determinism and output checks** as for every component.
7. **Manual gate** (by hand on Joey's machine, added to `docs/release.md`'s native checklist): The iOS system sheet with a Toast and an AlertDialog opened from inside it (nested host); BottomNav with Reduce Transparency on and off in both modes; VoiceOver and TalkBack on a Sheet (modal, name, focus, close), AlertDialog (focus on Cancel), Toast (announced, not focused) and BottomNav; keyboard up with a field in a Sheet; Android back with and without predictive back; reduce motion on and off; both modes; a Toast above BottomNav; a Toast above an open Sheet; the Sheet drag on a physical device. The 2026-11-08 limit stands: no one on the machine that writes the generator has a toolchain, so none of this is verified by the PR that adds the code.

## Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Android has no system sheet, so the runtime rebuilds drag, modality and back there | Android Sheet feels less native than iOS | The spec thresholds, `semantics` actions and `BackHandler`; manual device checklist |
| Android back needs `activity-compose` outside the four artifacts | Policy change | Allowed by Joey (answer 3), limited to the overlay layers and enforced by a runtime test; predictive back progress deferred |
| Modal accessibility is rebuilt by hand | Wrong focus or leaks behind the layer | One implementation in the runtime, a manual TalkBack and VoiceOver gate before the release that ships it |
| Hiding the content behind a layer from accessibility depends on the BOM version | Older BOMs show duplicate content to TalkBack | `clearAndSetSemantics` fallback; baseline recorded in the component's native notes |
| Android backdrop blur built from `GraphicsLayer` and `RenderEffect` is unproven, and draws the content twice | Frame drops or wrong clipping | A device spike first (API 31 and 24, both modes, scrolling content); solid fallback below API 31; system thin material stacked on the token fill on iOS needs the contrast check on a device |
| The iOS system sheet cannot take the scrim token, shadow or timing | Native differs from web | Listed in the props panel and native notes; surface fill and radius still come from tokens (iOS 16.4+) |
| A Toast or dialog opened inside a system sheet | Draws behind the sheet | Nested host inside every system sheet; manual gate |
| Behavior constants (25%, 80, 500, 0.95) live in the runtime | Drift from the web | Equivalence tests (testing item 4) |
| `present` grows into a layer language | Second compiler | Two layers only, no placement or gesture keys, Toast excluded on purpose |

## Open questions for Joey

Joey's answers are in [the table above](#joeys-answers-2026-11-16). What is left:

1. **Glass limit.** Joey set it to 5 glass layers on a screen, temporarily (rule 20 says two today). Placement rules stay: floating layers only, never on the page, cards, list rows or inside long scrolling lists. The cost on Android (content drawn twice behind each glass element) is the reason to keep a number. Changing DESIGN.md 5.8, 7.2, rule 20 and the skill's rule 20 is its own PR with a DECISIONS entry, not part of this addendum. *Recommendation:* make the change when the second glass component ships, and decide then whether 5 stays.
2. **iOS system sheet and the scrim.** Joey asked whether the web can imitate it. The system sheet dims with its own color, and its shadow and spring timing are the system's. On the web it is possible to approximate: `color-overlay-scrim` is already a token, so a darker or lighter dim is a token change, and CSS `linear()` can draw a spring-shaped easing. Matching exactly is not possible, because the platform vendor does not publish the dim color or the spring parameters and they change between iOS releases. It would also move web Sheet and Dialog away from `ease-enter` and `ease-exit`, which every layer uses. *Recommendation:* do not change the web. Keep the difference listed in the props panel; revisit after Joey has seen the iOS sheet on a device. If he wants it anyway, it is a separate token and motion decision. *Answer (Joey, 2026-11-18):* the web Sheet follows the iOS system sheet. The first step ships the parts the spec already defines with existing tokens: the drag handle and swipe to dismiss on a bottom Sheet ([DECISIONS 2026-11-18](../DECISIONS.md)). The scrim color and the spring timing stay on `color-overlay-scrim`, `ease-enter` and `ease-exit` until a separate token and motion decision. *Second answer (Joey, 2026-11-18):* match them too. A bottom Sheet on the web now uses `color-overlay-scrim-sheet`, `ease-spring` and `duration-spring`, web-only approximations with their sources in [DECISIONS 2026-11-18](../DECISIONS.md); the handle became drag-only like the iOS grabber the same day.
3. **Android blur spike.** Who runs it and on which devices. *Recommendation:* the spike is the first commit of the Android runtime, before BottomNav, and the checks are listed in decision 9.

## Suggested order of work

None of this starts before Joey says the addendum is final. In order, each its own commit: (a) the `present` vocabulary and the `margin` role activation, with their tests; (b) the layer runtime (host, motion table, detents, inset) for both platforms, with equivalence tests, and the Android backdrop blur spike; (c) Sheet; (d) AlertDialog, then Dialog straight after it (Joey, 2026-11-16); (e) Toast and the toaster; (f) BottomNav; (g) List (its own addendum, next, since many Pro screens depend on it); (h) Select. The wave-C line in the 2026-11-08 plan stays accurate: it needed this addendum first.

## What this changes in the repository

Only `docs/specs/2026-11-16-native-overlays-design.md` and an entry in `docs/DECISIONS.md` in this PR. The later work touches `components/binding-properties.json`, the schema (`behavior.present`), `packages/core/src/native/` (check, emit, runtime), the five specs and their docs pages, `docs/release.md` and `docs/cli.md`.
