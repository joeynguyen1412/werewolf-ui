# Sheet interactions: evidence

Baseline recorded on unchanged `sheet` sources off `origin/main` before any component fixes; final verification run after the last code edit on `feat/sphinx-sheet-scenarios`.

## Result

Baseline runs of `apps/docs/test/sheet-scenarios.json`, the four framework unit suites, and `.claude/skills/verify/playground/examples/sheet.mjs` exposed seven defects in the unchanged `sheet` code:

1. **Real-browser swipe termination (`drawer.threshold`, `drawer.snap`, all web frameworks):** `trackSwipe` registered a capture-phase `window` `pointerup` listener that queued `queueMicrotask(() => cancelSwipe())`. In Chromium, native event dispatch flushes microtasks after each listener when the JS stack is empty, so `cancelSwipe()` ran before the panel's bubble `onPointerEnd` handler and canceled every real-browser pointer/touch swipe.
2. **Axis/side change mid-drag (`drawer.axis`, all 4 frameworks):** Changing `side` from `"bottom"` to another side mid-drag left `data-swipe="dragging"` and inline `translate`/`opacity` active.
3. **Fast downward flick from expanded detent (`drawer.snap`, all 4 frameworks):** `onPointerEnd` checked `s.velocity >= sheetSwipeDismiss.velocity` whenever `s.offset > 0`, even when `s.startDetent === "expanded"`, causing a fast flick from `expanded` to dismiss instead of stopping at `resting`.
4. **Passive wheel listener (`drawer.scroll`, React):** `onBodyWheel` called `event.preventDefault()` inside a React `onWheel` prop (passive by default in React 19), logging `"Unable to preventDefault inside passive event listener invocation."` in Chromium.
5. **Selectable text drag (`drawer.text`, all 4 frameworks):** Dragging across selectable text inside `sheet-body` (`dx > dy` or active selection) started a sheet swipe (`data-swipe="dragging"`).
6. **Root scroll lock (`scroll-lock.root`, Vue, Svelte, Angular):** The Vue and Svelte dialog primitives and Angular's `useModalPage` only lock `document.body.style.overflow`, leaving `document.documentElement` (`<html>`) scrollable when `<html>` owns page scroll independently of `<body>`.
7. **Expand on initial autofocus (`drawer.snap`, Angular):** Opening an expandable bottom sheet focused the first field inside `sheet-body` via `useFocusScope`, triggering `(focusin)="swipe.onBodyFocus()"` and expanding from `resting` to `expanded` immediately on mount.

## Scenarios

| Suite | Unit, base | Chromium (`sheet-scenarios.json`), base | Chromium (browser checks), base | Unit, final | Chromium, final |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 17 of 18 | 11 of 15 | 6 of 11 | 18 of 18 | 15 of 15 + 11 of 11 |
| Vue | 16 of 18 | 11 of 15 | 5 of 11 | 18 of 18 | 15 of 15 + 11 of 11 |
| Svelte | 16 of 18 | 11 of 15 | 5 of 11 | 18 of 18 | 15 of 15 + 11 of 11 |
| Angular | 14 of 18 | not run | not run | 18 of 18 | not run |

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `drawer.snap` | Should a fast downward swipe from `expanded` stop at `resting` before dismissing? | Yes (`components/sheet.spec.json` + Sphinx `drawer.snap`): pulling down from `expanded` collapses to `resting`; only drags starting from `resting` (or exceeding distance/fraction thresholds past `resting`) dismiss. |
| `drawer.axis` | What happens when `side` changes away from `"bottom"` mid-drag? | Any active swipe is canceled and `data-swipe` / inline `translate` / `opacity` clear immediately. |
| `scroll-lock.ownership` / `scroll-lock.root` | Must an external `body` lock survive and must an independently scrolling `<html>` root stop? | Yes: external `overflow` on `body` and `html` is preserved via ref-counted snapshot/restore, and locking `document.documentElement` stops root scrolling while modal overlays are open. |

## Automated DOM

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `drawer.dismiss` | jsdom (React, Vue, Svelte, Angular) | Pass (2/2 × 4) | Pass (2/2 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `drawer.threshold` | jsdom (React, Vue, Svelte, Angular) | Pass (3/3 × 4) | Pass (3/3 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `drawer.backdrop` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `drawer.no-drag` | jsdom (React, Vue, Svelte, Angular) | Pass (2/2 × 4) | Pass (2/2 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `drawer.axis` | jsdom (React, Vue, Svelte, Angular) | 1/2 × 4 (changing `side` mid-drag failed in R/V/S/A) | Pass (2/2 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `drawer.snap` | jsdom (React, Vue, Svelte, Angular) | Pass in R (3/3); Fail in V/S (2/3, fast flick from expanded); Fail in A (0/3, autofocus expanded + fast flick) | Pass (3/3 × 4) | `apps/docs/test/sheet-scenarios.json` + `sheet-scenarios.test.*` |
| `dialog.cycle` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `dialog.nest` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `dialog.updates` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `apps/docs/test/sheet-scenarios.json` |
| `scroll-lock.ownership` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `sheet-scenarios.test.*` |
| `dialog.locks` | jsdom (React, Vue, Svelte, Angular) | Pass (1/1 × 4) | Pass (1/1 × 4) | `sheet-scenarios.test.*` |

## Automated Browser

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `drawer.dismiss` | Chromium (React, Vue, Svelte) | Pass (2/2 × 3) | Pass (2/2 × 3) | `sheet.mjs` |
| `drawer.threshold` | Chromium (React, Vue, Svelte) | Fail (mouse/touch 80px + fast flick failed in R/V/S due to `queueMicrotask` cancel; slow pull passed) | Pass (mouse & touch slow settle + fast flick × 3) | `sheet.mjs` |
| `drawer.backdrop` | Chromium (React, Vue, Svelte) | Pass (cancel + slow settle) | Pass (cancel + slow settle × 3) | `sheet.mjs` |
| `drawer.no-drag` | Chromium (React, Vue, Svelte) | Pass (2/2 × 3) | Pass (2/2 × 3) | `sheet.mjs` |
| `drawer.axis` | Chromium (React, Vue, Svelte) | 1/2 × 3 (changing `side` mid-drag failed in R/V/S) | Pass (2/2 × 3) | `sheet.mjs` |
| `drawer.snap` | Chromium (React, Vue, Svelte) | Fail (drag up/down + fast flick from expanded failed in R/V/S) | Pass (drag up/down + fast flick from expanded × 3) | `sheet.mjs` |
| `drawer.scroll` | Chromium (React, Vue, Svelte) | Fail in R (passive wheel `preventDefault` error); Pass in V/S | Pass (wheel & touch handoff × 3) | `sheet.mjs` |
| `drawer.text` | Chromium (React, Vue, Svelte) | Fail in R/V/S (text selection drag set `data-swipe="dragging"`) | Pass (text drag stays idle × 3) | `sheet.mjs` |
| `dialog.cycle` | Chromium (React, Vue, Svelte) | Pass (1/1 × 3) | Pass (1/1 × 3) | `sheet.mjs` |
| `dialog.nest` | Chromium (React, Vue, Svelte) | Pass (1/1 × 3) | Pass (1/1 × 3) | `sheet.mjs` |
| `scroll-lock.ownership` & `dialog.locks` | Chromium (React, Vue, Svelte) | Pass (1/1 × 3) | Pass (1/1 × 3) | `sheet.mjs` |
| `scroll-lock.root` | Chromium (React, Vue, Svelte) | Pass in R; Fail in V/S (`html` scrolled from 100 to 400) | Pass (root `html` stays locked at 100 × 3) | `sheet.mjs` |
| `presence.reopen` | Chromium (React, Vue, Svelte) | Pass (1/1 × 3) | Pass (1/1 × 3) | `sheet.mjs` |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `drawer.scroll` (physical touch) | Physical touch device (iOS Safari / Android Chrome) | Verified via Chromium CDP touch emulation (`hasTouch: true`) in `sheet.mjs` | OS rubber-band overscroll and momentum physics differ from CDP touch events |
| `dialog.rotate`, `accessibility.orientation` | Physical phone rotation | Verified viewport resize and `visualViewport` in jsdom (`apps/docs/test/sheet.test.tsx`) | Real OS orientation change timing not tested |
| `dialog.announce`, `dialog.isolate`, `dialog.boundary` | Screen reader (VoiceOver / NVDA / TalkBack) | Verified ARIA attributes (`role="dialog"`, `aria-labelledby`, `aria-describedby`, `aria-hidden` on background) in unit and Chromium suites | Spoken announcement order and virtual cursor confinement not tested |

## Excluded

| ID | Reason |
| --- | --- |
| `drawer.edge`, `drawer.edge-dismiss` | `Sheet` has no edge-swipe-to-open gesture (`components/sheet.spec.json`); it opens from `SheetTrigger` or `open`. |
| `drawer.stack` | `components/sheet.spec.json` explicitly prohibits nested sheets (`"Do not open a sheet from a sheet"`). Nested overlays use `Dialog` / `Popover` / `Select` (`dialog.nest`, `dialog.locks`). |
| `drawer.latest` | `Sheet` detents are internal (`"resting"` / `"expanded"`); external visibility is covered by `dialog.updates` and `dialog.notify`. |
| `presence.interrupted` | Covered by `presence.reopen` and `dialog.updates` (unmount while open); `Sheet` does not expose a separate animation-cancellation imperative API. |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs sheet` on Node v26.15.1 and Vite 8.4.0:

| Entry | Minified before | Gzip before | Minified after | Gzip after | Gzip delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 27,459 | 8,389 | 28,224 | 8,613 | +224 |
| Vue | 30,391 | 9,374 | 30,987 | 9,656 | +282 |
| Svelte | 34,754 | 10,161 | 35,318 | 10,421 | +260 |

## Commands

```bash
(cd apps/docs && ../../node_modules/.bin/vitest run test/sheet.test.tsx test/sheet-scenarios.test.tsx test/registry-classes.test.ts test/interaction-scenarios.test.ts test/component-tested-line.test.tsx test/home-behavior.test.tsx test/no-references.test.ts)
npm run typecheck -w @werewolf-ui/docs
npm test -w @werewolf-ui/vue
npm test -w @werewolf-ui/svelte
npm test -w @werewolf-ui/angular
node .claude/skills/verify/playground/examples/sheet.mjs
node scripts/measure-component.mjs sheet
npm run check:comments
node packages/cli/scripts/pro-guard.mjs
node --test packages/cli/test/interaction-workflow.test.mjs
```
