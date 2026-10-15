# Wave 1 audit

Status: decided by Joey on 2026-10-15. The audit started from `origin/main` at `4bb3e64` and specs were rebased on `e527b40`; PRs #159 and #160 are now on `main`. z-index, safe-area spacing, panel widths and chart role aliases are implemented there. Unimplemented component specs remain in `components/drafts/` until their components are in the registry (the registry build requires a component for every spec in `components/`). Rating is implemented on `main` with its registry entry, docs and tests; its spec moved from `components/drafts/rating.spec.json` to `components/rating.spec.json`, with `status` draft like every other spec in `components/`. NumberInput has moved from `components/drafts/` into `components/` with its registry implementation on `main` (#161).

Scope: the Wave 1 row of the "Build waves" section in [docs/component-backlog.md](../component-backlog.md). Evidence is code and tests on `main`.

## Audit table

| Item | Backlog requirement | Current implementation | Current spec | Tests and docs | Verdict | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| NumberInput | Quantities with step buttons; `min`, `max`, `step`, `format` | `registry/werewolf/ui/number-input.tsx`, text input, locale parsing, keyboard stepping and formatted form value | `components/number-input.spec.json` | `apps/docs/test/number-input.test.tsx`, docs preview | Implemented on `main` (#161); format API decided 15/10 (Q1 to Q3: `formatOptions`, `null` on clear, buttons at the end) | `registry/werewolf/ui/number-input.tsx`, `registry/werewolf/ui/input.tsx` |
| Stepper | Steps of a flow in order (not Tabs); `steps`, `current`, `orientation` | `registry/werewolf/ui/stepper.tsx`; completed steps are buttons, current and upcoming are not | `components/stepper.spec.json` | `apps/docs/test/stepper.test.tsx`, generated docs page and preview | Implemented in a review PR; linkable steps decided 15/10 (Q4: completed steps are buttons) | `registry/werewolf/ui/stepper.tsx`, `registry/werewolf/ui/tabs.tsx`, `progress.tsx` |
| Rating | Short score with optional half steps and display-only mode | Implemented as a named radiogroup, with one visual star per level and locale-aware value text | Full component spec | Interactive, read-only, keyboard, localization and binding tests; docs page and registry entry | Implemented on `main`; half steps and no reset to 0 follow the 15/10 decisions (Q5, Q6) | `components/rating.spec.json`, `registry/werewolf/ui/rating.tsx`, `apps/docs/test/rating.test.tsx` |
| ScrollArea | Scrollable panels with a styled scrollbar; `orientation`, `type` | None. Menus and Sheet use `overflow-y-auto` | None before | None | New, draft spec written; rendering approach decided 15/10 (Q7: native scrollbar styling) | `components/drafts/scroll-area.spec.json`, `registry/werewolf/ui/dropdown-menu.tsx:15`, `sheet.tsx:23` |
| HoverCard | Preview of a linked item; `openDelay`, `closeDelay`, `side` | None. Tooltip is a short label, Popover opens on click | None before | None | New, draft spec written | `components/drafts/hover-card.spec.json`, `registry/werewolf/ui/tooltip.tsx`, `popover.tsx` |
| ContextMenu | Right-click menu reusing DropdownMenu items | None. DropdownMenu items exist and are reusable | None before | `apps/docs/test/dropdown-menu.test.tsx` covers the shared items | New (thin root and trigger over the shared item parts); draft spec written; touch decided 15/10 (Q8: own long press plus mouse and keyboard) | `components/drafts/context-menu.spec.json`, `registry/werewolf/ui/dropdown-menu.tsx`, `components/dropdown-menu.spec.json` |
| BottomNav | Tab bar below md (DESIGN: "sidebar to tab bar") | None. Sidebar opens a Sheet below md instead | None before | None | New, draft spec written; relation to Sidebar decided 15/10 (Q9: separate components) | `components/drafts/bottom-nav.spec.json`, `registry/werewolf/ui/sidebar.tsx`, DESIGN.md:473 |
| DatePicker `mode="range"` | Range selection | Done: `mode?: "single" \| "range"`, `value?: Date \| DateRange`, only a complete range is reported | `mode` enum `single`/`range` documented; `value`, `defaultValue` typed `string` in the spec | `apps/docs/test/date-picker.test.tsx`, `calendar.test.tsx`, `picker-playground.test.tsx` | Exists. No change. Schema limit: the prop `type` enum has no object or union, so `Date \| DateRange` cannot be expressed precisely (see Limits) | `registry/werewolf/ui/date-picker.tsx:40-43`, `components/date-picker.spec.json`, `docs/specs/2026-10-08-calendar-range-design.md` |
| Sheet `side="bottom"` | Bottom sheet that covers Drawer and ActionSheet | Done: `side` top/right/bottom/left, bottom has `rounded-t-page`, slide-in and `animate-exit-slide-bottom`, heights by `size` | `side` enum with `bottom` | `apps/docs/test/sheet.test.tsx` | Exists. No change | `registry/werewolf/ui/sheet.tsx:35,50-57`, `components/sheet.spec.json` |
| Sheet `swipeToDismiss` | Swipe to close | Missing. No pointer or drag code in `sheet.tsx`; only Toast and ColorPicker handle drag | Not in spec | None | Decided 15/10 (Q10: on by default, bottom only); added to `components/sheet.spec.json` (spec only) | `registry/werewolf/ui/sheet.tsx`, `registry/werewolf/ui/toast.tsx` |
| Header `collapsible` | "header `collapsible`", no details | Three candidates: Sidebar `collapsible` icon/offcanvas/none (done); SidebarBrand header that shows the toggle when collapsed (DECISIONS:903); the docs site header that folds links into a Sheet below lg (docs app, not registry, DECISIONS:270). No registry Header or Navbar (Navbar is Wave 2) | Sidebar spec covers its collapse | `sidebar*.test.tsx`, `header-controls.test.tsx` | Decided 15/10 (Q11): dropped from Wave 1; nothing written | `registry/werewolf/ui/sidebar.tsx:80-130,269`, `apps/docs/components/site-header-frame.tsx` |
| Safe area spacing | Safe area as spacing tokens | Implemented: four `spacing-safe-*` aliases, `viewport-fit=cover`, and safe padding on Sheet/Toast | n/a | Foundation, Sheet and responsive example tests | Done in merged PR #159 | `tokens/alias.json`, `registry/werewolf/ui/sheet.tsx`, `toast.tsx`, token memo section 1 |
| Chart colors | Stable series role aliases | `tokens/chart-palette.json` provides the CVD-checked hue order; `color-chart-1..8` resolve to those ordered hues | n/a | Token output, CVD and contrast tests | Implemented in merged PR #160; values intentionally follow hue solids per approved memo decision 1 | `tokens/chart-palette.json`, `tokens/alias.json`, token memo section 2 |
| z-index scale | Layer scale | Implemented: six role tokens and registry/docs usages; Tabs `after:-z-1` stays local | n/a | Token, registry class and foundation tests | Done in merged PR #159 | `tokens/alias.json`, `registry/`, `apps/docs/components/`, token memo section 3 |
| Panel widths | Width tokens | Implemented: sidebar, popover and sm/md/lg panel roles | n/a | Token, registry class and foundation tests | Done in merged PR #159 | `tokens/alias.json`, `registry/`, `apps/docs/`, token memo section 4 |

## Decisions (Joey, 2026-10-15)

- Q8 ContextMenu: own long press on touch, plus right click, Shift+F10 and the Menu key. A native contextmenu after the long press is ignored.
- Q11 header `collapsible`: dropped from Wave 1.
- Q10 Sheet swipe: contract below approved, default on, bottom only. Added to `components/sheet.spec.json` (spec only).
- Q9 BottomNav and Sidebar: separate, no shared items; `hideFrom` removed.
- Q1 to Q3 NumberInput: `formatOptions` (Intl.NumberFormat options), cleared value `null`, step buttons stacked at the end (side by side on touch).
- Q4 Stepper: completed steps are buttons that go back.
- Q5, Q6 Rating: `allowHalf`, no reset to 0 on re-click.
- Q7 ScrollArea: native scrollbar styling only.
- Schema: `type` `object`, `tsType`, states `read-only` and `current` added.

## Spec files

Created (all `status: "draft"` when this audit was written; implemented components move to `components/` with their registry code):

- `components/number-input.spec.json` (implemented on `main`)
- `components/rating.spec.json` (implemented on `main`)
- `components/drafts/scroll-area.spec.json`
- `components/drafts/hover-card.spec.json`
- `components/drafts/context-menu.spec.json`
- `components/drafts/bottom-nav.spec.json`

Rating moves to `components/rating.spec.json` with its registry implementation on `main`. Updated: `components/date-picker.spec.json` (`tsType` `Date | DateRange`), `components/sheet.spec.json` (`swipeToDismiss`, `handleLabel`), `components/spec.schema.json`.

## Implementation status

Pending review in `feat/wave1-components`: ScrollArea, HoverCard, ContextMenu and BottomNav have registry source, active component specs, docs examples and regression tests. Their specs remain `draft` until approval. NumberInput, Stepper and Rating are implemented on `main`. DatePicker range and Sheet swipe are outside this implementation update.

The schema has no field for open questions, so each spec named its questions in `description` or the prop description and pointed here. All were decided 15/10. Default labels (`Increase`, `Main`, status words) have EN and VI copy in the specs (decided 15/10).

## Sheet `swipeToDismiss` contract (approved, bottom only, default on)

- Scope: `side="bottom"` only. Prop `swipeToDismiss?: boolean`, default `true`.
- Direction: drag toward the sheet's own edge only. Dragging the other way gives resistance (rubber band, at most a small offset), never grows the sheet.
- Start: pointer down on the handle or header always starts; on the body only when its scroll is at the top, so content scroll wins.
- Threshold: dismiss when the drag passes a distance threshold (proposal: 25 percent of the sheet height, at least 80px) or a release velocity threshold (proposal: 0.5 px/ms toward the edge). Approved.
- Cancel and snap-back: below threshold, or on pointercancel, the sheet returns to rest with `duration-medium` and `ease-standard`. During drag, the scrim fades with the offset.
- Dismissal: past threshold, the sheet finishes the slide with `animate-exit-slide-bottom` and calls `onOpenChange(false)` once, the same path as Escape, so focus returns to the trigger.
- Reduced motion: the sheet follows the finger (direct manipulation stays), but snap-back and exit become a fade.
- Touch and keyboard: swipe is an extra path only. Escape, the close button and the scrim stay. The handle, when shown, is a button named by `handleLabel` (default EN `Close`, VI `Đóng`) so keyboard and screen reader users have an equivalent.
- Safe area: the bottom sheet pads its bottom with `spacing-safe-bottom`; the token reads `env(safe-area-inset-bottom, 0px)`. The docs viewport sets `viewport-fit=cover` (implemented in #159).
- `dismissible={false}` (backlog P3) disables swipe too.

## Tokens

Token findings are owned by the Designer: see [token-memo-wave1.md](token-memo-wave1.md). Short version reused from it and from the evidence above:

- Existing after #159: spacing `spacing-xs` to `spacing-4xl`, four `spacing-safe-*` roles, `size-element-*`, `size-panel-*`, `size-target-min`, z-index roles, hue solids and `chartPalette` order.
- Chart: `color-chart-1..8` give series stable role names while their values follow the CVD-checked hue order, as approved in the token memo. Series 1 is checked against page and surface backgrounds.
- Chart aliases are implemented in #160. Component specs remain drafts until each implementation moves its spec into `components/` with the registry entry.

## Questions for Joey (answered, kept for the record)

All decided by Joey on 15/10; the answers are in the Decisions section above.

1. Q8 ContextMenu on touch: iOS Safari does not fire `contextmenu` on long press. A) implement our own long press (timer, move cancel, no text-selection conflict), B) mouse and keyboard only (right click, Shift+F10, Menu key) and say on touch use a visible DropdownMenu.
2. Q11 "header `collapsible`": which header? A) Sidebar `collapsible` (exists, so duplicate), B) SidebarHeader / brand behavior (exists per DECISIONS:903), C) a new app Header that hides on scroll (would belong to Navbar in Wave 2), D) a collapsible Card or Dialog header. Nothing assumed.
3. Q10 Sheet swipe: approve the contract above, thresholds (25 percent / 80px, 0.5 px/ms), default off or on with the handle, and whether left and right sides swipe too.
4. Q9 BottomNav and Sidebar: one shared item list that renders as Sidebar from md and BottomNav below (Sidebar then stops opening a Sheet below md), or two independent components? Is `hideFrom` needed or always md?
5. Q1 NumberInput format: A) `formatOptions` taking an Intl.NumberFormat options object (currency, percent, unit), B) `format` and `parse` functions, C) no formatting in v1, use `leadingText`/`trailingText`.
6. Q2 NumberInput empty value: `null`, `undefined` or `NaN` from `onValueChange` when the field is cleared.
7. Q3 NumberInput step buttons: on both ends (minus left, plus right) or stacked at the end; and press-and-hold repeat yes or no.
8. Q4 Stepper: are completed steps clickable (buttons via `onStepSelect`) or always static?
9. Q5 Rating: half stars (`allowHalf`, input or display only)? Q6: can the user clear back to 0 by choosing the current value again? Decided 15/10: half stars yes; no reset to 0.
10. Q7 ScrollArea: styled native scrollbar (CSS `scrollbar-*`, smallest code, less control on some browsers) or custom drawn thumb on a primitive (consistent look, more code). Default `type`.

Spec and schema (not blocking):

11. The spec schema's prop `type` has no object, array or union. DatePicker `value` (`Date | DateRange`) and Stepper `steps` are typed `string` with the real type in the description. Extend the schema (for example a `tsType` string) or keep it?

## Backlog corrections (approved, applied to docs/component-backlog.md)

- Wave 2, Navbar "with Menubar mode": a menubar (`role="menubar"`, application menus) is not a site navbar of links. Suggest dropping the Menubar mode.
- Wave 4, TypingIndicator "as a Spinner variant": it should be part of MessageList with `role="status"`, not a Spinner variant.
- Wave 2, "filter chips are Token": suggest a ToggleGroup variant `chip` with `aria-pressed`, not Token (also closes backlog open question 5).
- ActionSheet: a DropdownMenu that renders as a bottom Sheet below md, rather than only a Sheet.
- Wave 3, CardInput as Input `format`: it is three fields, `autocomplete` `cc-number`, `cc-exp`, `cc-csc`, with `inputmode="numeric"`.
- Wave 3, InputOTP: one input with `autocomplete="one-time-code"`, not one input per digit.

## Limits

- Specs have no registry code, docs page or tests, so `button.test.tsx`-style class checks cannot run on them yet. When code lands, `apps/docs/test/specs.test.ts` and the token-binding tests apply.
- Default label strings have EN and VI copy in the specs (decided 15/10).
- Thresholds and delays (`openDelay` 600, `closeDelay` 300, swipe values) are proposals.
