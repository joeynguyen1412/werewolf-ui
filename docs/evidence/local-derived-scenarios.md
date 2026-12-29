# Local derived interaction scenarios: evidence

Baseline recorded on unchanged `toolbar`, `message-actions`, `message-bubble`, and `token` sources off `origin/main` before any component fixes; final verification run after the last edit on `feat/sphinx-local-derived-scenarios`.

## Summary

| Component | Framework | Unit, base | Unit, now |
| --- | --- | ---: | ---: |
| Toolbar | React | 3 of 4 | 4 of 4 |
| Toolbar | Vue | 3 of 4 | 4 of 4 |
| Toolbar | Svelte | 2 of 4 | 4 of 4 |
| Toolbar | Angular | 3 of 4 | 4 of 4 |
| MessageActions | React | 1 of 3 | 3 of 3 |
| MessageActions | Vue | 2 of 3 | 3 of 3 |
| MessageActions | Svelte | 2 of 3 | 3 of 3 |
| MessageActions | Angular | 2 of 3 (1 unhandled error) | 3 of 3 |
| MessageBubble | React | 1 of 1 | 1 of 1 |
| MessageBubble | Vue | 1 of 1 | 1 of 1 |
| MessageBubble | Svelte | 1 of 1 | 1 of 1 |
| MessageBubble | Angular | 0 of 1 | 1 of 1 |
| Token | React | 3 of 3 | 3 of 3 |
| Token | Vue | 3 of 3 | 3 of 3 |
| Token | Svelte | 3 of 3 | 3 of 3 |
| Token | Angular | 3 of 3 | 3 of 3 |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs toolbar message-actions message-bubble token` (Node `v26.15.1`, Vite `8.4.0`). Angular is not measured by this script.

| Component | Entry | Minified before | Gzip before | Minified after | Gzip after | Gzip delta | Budget |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `toolbar` | React | 7,774 | 3,103 | 7,835 | 3,129 | +26 B | <= 300 B |
| `toolbar` | Vue | 7,654 | 3,120 | 7,721 | 3,147 | +27 B | <= 300 B |
| `toolbar` | Svelte | 7,864 | 3,147 | 7,988 | 3,196 | +49 B | <= 300 B |
| `message-actions` | React | 46,813 | 17,367 | 46,917 | 17,415 | +48 B | <= 300 B |
| `message-actions` | Vue | 55,765 | 19,640 | 55,830 | 19,670 | +30 B | <= 300 B |
| `message-actions` | Svelte | 61,969 | 20,525 | 62,044 | 20,560 | +35 B | <= 300 B |
| `message-bubble` | React | 22,368 | 6,678 | 22,368 | 6,678 | +0 B | <= 300 B |
| `message-bubble` | Vue | 29,441 | 8,848 | 29,441 | 8,848 | +0 B | <= 300 B |
| `message-bubble` | Svelte | 34,767 | 9,622 | 34,767 | 9,622 | +0 B | <= 300 B |
| `token` | React | 6,361 | 2,361 | 6,361 | 2,361 | +0 B | <= 300 B |
| `token` | Vue | 6,723 | 2,601 | 6,723 | 2,601 | +0 B | <= 300 B |
| `token` | Svelte | 7,127 | 2,756 | 7,127 | 2,756 | +0 B | <= 300 B |

## Defects found on base and minimal fixes

1. **Svelte `ToggleGroupItem` inside `Toolbar` dropped `tabindex="-1"` on state change (`local.toolbar.nested-toggle-group`, Svelte):** Because `ToggleGroupItem.svelte` passed `tabindex={group.roving ? ... : undefined}` alongside `{...rest}`, Svelte's attribute effect deleted `tabindex="-1"` (imperatively managed by `Toolbar`'s `useCompositeFocus`) whenever `on` toggled, leaving two controls with `tabIndex === 0`. Omitted `tabindex` from `ToggleGroupItem.svelte` when `!group.roving`, and guarded `sync()` in `composite-focus.svelte.ts` while observing `"tabindex"`.
2. **React `MessageActions` `Tooltip` clobbered `PopoverTrigger` `data-state="open"` (`local.message-actions.hover-and-focus-reveal`, React):** Wrapping `<PopoverTrigger asChild>` inside `<Tooltip>` caused the trigger's `data-state` to stay `"closed"` while the reaction popover was open, so `[data-slot="message-bubble-toolbar"]`'s `has-data-[state=open]` selector could not keep the floating toolbar revealed. Added `data-state={open ? "open" : undefined}` on `[data-slot="message-actions"]` when open.
3. **Inherited `[dir="rtl"]` ancestor direction in `Toolbar` and `MessageActions` (`local.toolbar.rtl`, `local.message-actions.keyboard-reach`, all 4 frameworks):** Reading only `getComputedStyle(el).direction` returned `""` in `jsdom` when `dir="rtl"` was placed on an ancestor rather than inline on the toolbar element. Kept `getComputedStyle(el).direction` first and fell back to `el.closest('[dir="ltr"],[dir="rtl"]')?.getAttribute("dir")` across `readDirection` (used by React `Toolbar`), React `MessageActions`, Vue/Svelte/Angular `composite-focus`, and Vue/Svelte/Angular `MessageActions`.
4. **Angular `Tooltip` `PointerEvent` guard in non-pointer/jsdom environments (`local.message-actions.keyboard-reach`, Angular):** `tooltip.ts` evaluated `event instanceof PointerEvent` without checking `typeof PointerEvent !== "undefined"`, throwing `ReferenceError: PointerEvent is not defined` during keyboard focus transitions inside `MessageActions`. Added `typeof PointerEvent !== "undefined"`.
5. **Angular `MessageBubble` checkbox mutated local `checked` state before `MessageList` selection (`local.message-bubble.multi-select-toggle`, Angular):** Clicking `[role="checkbox"]` inside `<ww-message-bubble>` invoked `Checkbox.toggle()` before `(click)="pick($event)"` bubbled to `MessageBubble`, causing `aria-checked` to drift from a controlled/held `MessageSelection`. Added a capture-phase `click` listener on `<ww-message-bubble>` to call `event.preventDefault()` on `[data-slot="message-bubble-select"] [role="checkbox"]` before `Checkbox.toggle()` runs.

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `local.toolbar.nested-toggle-group` | How should nested `ToggleGroup` controls share focus inside `Toolbar`? | `Toolbar` provides `CompositeFocusContext` (`COMPOSITE_FOCUS` in Angular), disabling `ToggleGroup`'s internal roving focus so the whole toolbar keeps a single `tabIndex=0` Tab stop across buttons, toggle groups, and inputs (`components/toolbar.spec.json`). |
| `local.toolbar.text-input-arrow-passthrough` | What happens when arrow keys or Home/End are pressed inside a text input inside `Toolbar`? | The text field stays part of the toolbar's single Tab stop, while `ArrowLeft`, `ArrowRight`, `Home`, and `End` pass through (`defaultPrevented === false`) so text caret navigation stays intact (`components/toolbar.spec.json`). |
| `local.message-actions.hover-and-focus-reveal` | How is `MessageActions` revealed without trapping keyboard or touch users? | `[data-slot="message-bubble-toolbar"]` defaults to `opacity-0 pointer-events-none` and reveals via hover (`group-hover/message`), focus (`group-focus-within/message`), touch tap (`data-active="true"`), and open popover/menu (`has-data-[state=open]`) without removing buttons from the DOM or tab order (`components/message-bubble.spec.json`). |
| `local.message-bubble.multi-select-toggle` | What clicks toggle row selection vs child actions in selection mode? | Clicking the row or its selection checkbox calls `selection.toggle(value, shiftKey)` without double-toggling and without mutating checkbox state independently of `selection.isSelected`; interactive descendants (`button`, `a`, `input`, `textarea`, `select`, `label`, `[role="button"]`, `[role="checkbox"]`) keep their own clicks (`components/message-bubble.spec.json`). |
| `local.token.remove-focus-handoff` | Where does focus go after removing a `Token`? | `Token` renders a native `<button type="button" data-slot="token-remove">` with `removeLabel`; when embedded in `Tokenizer`, removing any token returns focus to `[data-slot="tokenizer-input"]`, and standalone token lists hand focus to the next token's remove button or a fallback control (`components/token.spec.json`). |

## Automated DOM (`verify: dom`)

Environment: `jsdom` via Vitest (`apps/docs/test/local-derived-interactions.test.tsx`, `packages/{vue,svelte,angular}/test/local-derived-interactions.test.ts`).

| ID | Scenario | Baseline (R / V / S / A) | Final (R / V / S / A) | Evidence |
| --- | --- | --- | --- | --- |
| `local.toolbar.roving-tabindex` | Single Tab stop, disabled skip, wrapping/clamping, vertical Up/Down | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.toolbar.nested-toggle-group` | Single Tab stop across nested single/multiple `ToggleGroup` via `CompositeFocusContext` | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.toolbar.rtl` | Reversed `ArrowLeft` and `ArrowRight` for explicit and inherited `dir="rtl"` | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.toolbar.text-input-arrow-passthrough` | Arrow and Home/End passthrough inside text `<input>` within `Toolbar` | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.message-actions.hover-and-focus-reveal` | Hover/focus/touch/open-popover reveal classes, `data-active`, and `[data-state="open"]` | Fail / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.message-actions.pin-toggle-feedback` | `aria-pressed` state and outline/filled pin icon cross-fade | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.message-actions.keyboard-reach` | Toolbar roving tabindex, Home/End wrapping, custom children, and RTL | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.message-bubble.multi-select-toggle` | Row/checkbox toggle, Shift range, Escape exit, child guard, and controlled hold | Pass / Pass / Pass / Fail | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.token.remove-keyboard-and-pointer` | Focusable native remove button activation via pointer and Enter/Space | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.token.disabled-suppresses-remove` | Disabled attributes, hidden remove button, and click suppression | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |
| `local.token.remove-focus-handoff` | Focus handoff to `Tokenizer` input and adjacent `Token` remove button | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `local-derived-interactions.test.*` |

## Automated Browser (`verify: browser`)

No browser playground scene exists for `toolbar`, `message-actions`, `message-bubble`, or standalone `token`; `tokenizer` (which hosts removable `Token` instances) is already verified in Chromium (`docs/evidence/otp-tokenizer-interactions.md`).

| ID | Environment | Status | Notes |
| --- | --- | --- | --- |
| `local.toolbar.*`, `local.message-actions.*`, `local.message-bubble.*`, `local.token.*` | Chromium playground | Not run (no playground scene) | Covered by `jsdom` DOM tests across all 4 frameworks; CSS `:hover` / `:focus-within` / `has-[data-state=open]` visual opacity transitions are verified via utility class assertions and spec bindings rather than computed pixel paint in a browser |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `local.message-actions.hover-and-focus-reveal` | Real browser pointer hover + touch tap + screen reader | Verified Tailwind hover/focus-within/active/`has-data-[state=open]` classes, `data-active` touch toggle, and `[data-state="open"]` in DOM | Real browser CSS `:hover` and `pointer-fine` sticky hover vs touch tap timing not exercised in Chromium |
| `local.toolbar.*`, `local.message-actions.keyboard-reach` | Screen readers (VoiceOver, NVDA) and real RTL browser layout | Verified `role="toolbar"`, `aria-label`, `aria-orientation`, `tabIndex` roving, and `dir="rtl"` arrow reversal in DOM | Spoken announcements for nested `ToggleGroup` inside `Toolbar` and visual RTL alignment not exercised |
| `local.token.remove-keyboard-and-pointer` | Real browser native button Enter/Space activation | Verified native `<button type="button">` focusability, non-prevented `Enter`/`Space` keydown, and `click` callback in DOM | Synthetic `jsdom` `keydown` does not synthesize `click` as a real browser engine does |

## Excluded

| ID | Reason |
| --- | --- |
| `local.toolbar.overflow-menu` | `Toolbar` has no built-in overflow menu or responsive collapse (`components/toolbar.spec.json`); all controls remain visible in DOM order. |
| `local.token.inline-edit` | `Token` is an immutable pill (`components/token.spec.json`) with no inline edit mode. |

## Commands

```bash
npm run build:tokens
npm run build:cli
(cd apps/docs && npx vitest run test/local-derived-interactions.test.tsx test/toolbar.test.tsx test/message-actions.test.tsx test/message-bubble.test.tsx test/token.test.tsx test/no-references.test.ts test/registry-classes.test.ts test/component-tested-line.test.tsx test/home-behavior.test.tsx)
npm run typecheck -w @werewolf-ui/docs
npm test -w @werewolf-ui/vue
npm test -w @werewolf-ui/svelte
npm test -w @werewolf-ui/angular
node scripts/measure-component.mjs toolbar message-actions message-bubble token
npm run check:comments
node packages/cli/scripts/pro-guard.mjs
```
