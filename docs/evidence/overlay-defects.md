# Overlay Defects Evidence

Baseline reproduction, fixes, bundle impact, and regression verification for the three Wave 2B overlay defects across React, Vue, Svelte, and Angular.

**Result:** All three overlay defects are fixed and covered by Vitest DOM tests, Chromium playground checks, and Angular parity tests. Every modified component stays under the +300 gzip byte production budget (`+290` B max).

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `select-long-press` | What happens when a user long-presses outside an open React `Select` list? | `SelectContent` closes on touch `pointerdown`, then keeps `document.body.style.pointerEvents = "none"` and a capture `click` guard until `click`, `pointercancel`, or `400ms` after `pointerup` so a delayed `click` never hits controls behind the list. |
| `modal-popover-trigger` | Can a user tap the trigger to close a modal `Popover`? | Yes. While mounted in `modal` mode, `Popover` sets `trigger.style.pointerEvents = "auto"` and skips outside-dismiss for events inside the trigger across React, Vue, Svelte, and Angular, restoring `pointerEvents` when closed. |
| `menu-touch-swipe` | Should a touch swipe outside a modal `DropdownMenu` or `ContextMenu` close the menu? | Yes. Vue, Svelte, and Angular now dismiss modal menus on `pointercancel` or `400ms` after `pointerup` when no `click` follows (honoring app cancellation), matching React. |
| `menu-dialog-right-press` | How are the 12 macOS right-press `selectstart` / text-selection failures in `menu-dialog.mjs` treated? | `menu-dialog.mjs` removes only the Vue/Svelte swipe skip. On macOS Chromium, mouse/pen right-press inside `Dialog`, `Sheet`, and `AlertDialog` triggers native word selection (`"Inside"`) / `selectstart` even on unmodified React menus; Linux CI (`ubuntu-latest`) runs the full check unmodified. |

## Automated DOM

Environment: Vitest + `happy-dom` across `apps/docs`, `packages/vue`, `packages/svelte`, and `packages/angular`.

| Suite | Baseline | Final | Evidence |
| --- | --- | --- | --- |
| React `Select` long-press (`apps/docs/test/select-touch.test.tsx`) | 2 failed, 2 passed of 4 | 4 passed of 4 | Closing via touch `pointerdown` keeps `document.body.style.pointerEvents = "none"` across a long press until `click` / `pointercancel` / `400ms` after `pointerup` and cleans up on unmount. |
| React modal `Popover` trigger tap (`apps/docs/test/popover-touch.test.tsx`) | 1 failed, 2 passed of 3 | 3 passed of 3 | `trigger.style.pointerEvents` stays `"auto"` while modal content is open, restores to `""` on close, and trigger target is ignored by outside-dismiss handlers. |
| React overlay, class, and reference regressions (`apps/docs` 10 files + `typecheck`) | Not run separately | 2186 passed of 2186 + `typecheck` passed | `select.test.tsx` (23), `select-touch.test.tsx` (4), `popover.test.tsx` (8), `popover-touch.test.tsx` (3), `dropdown-menu.test.tsx` (24), `dropdown-menu-touch.test.tsx` (5), `dropdown-menu-layers.test.tsx` (29), `context-menu.test.tsx` (16), `no-references.test.ts` (3), `registry-classes.test.ts` (2071). |
| Vue modal menu touch swipe (`packages/vue/test/dropdown-menu-layers.test.ts` + workspace) | 4 failed, 3 passed of 7 | 7 passed of 7 (97 files / 1547 tests + `vue-tsc`) | `pointercancel` and `pointerup` + `400ms` swipe outside modal `DropdownMenu` and `ContextMenu` close the menu without leaking the press. |
| Svelte modal menu touch swipe (`packages/svelte/test/dropdown-menu-layers.test.ts` + workspace) | 4 failed, 68 passed of 72 | 72 passed of 72 (95 files / 1625 tests + `svelte-check`) | `pointercancel` and `pointerup` + `400ms` swipe outside modal `DropdownMenu` and `ContextMenu` close without breaking mouse/pen click guards or unmount cleanup. |
| Angular overlay & menu parity (`packages/angular/test/{overlay,menu,select}-behavior.test.ts`) | Parity added with fixes | 17 + 20 + 16 passed (95 files / 1548 tests + `ngc`) | Verified modal `Popover` trigger tap (`overlay-behavior.test.ts`) and modal menu `pointercancel` / `pointerup`+`400ms` swipe (`menu-behavior.test.ts`). |

## Automated Browser

Environment: Headless Chromium against the Vite playground (`.claude/skills/verify/playground/`, `WW_CONCURRENCY=3` / `4` on macOS).

| Check | Baseline | Final | Evidence |
| --- | --- | --- | --- |
| `overlay-defects.mjs` (React, Vue, Svelte) | 16 of 20 checks passed (`tsx Select: long press` leaked `clicks: 1`; `tsx/vue/svelte Popover (modal=true, keep=true): tap on trigger` left open `1`) | 20 of 20 checks passed (`WW_CONCURRENCY=3`) | React `Select` long press closes without leaking a click; modal `Popover` closes on trigger tap in React, Vue, and Svelte even when outside dismiss is prevented. |
| `menu-dialog.mjs` swipe checks (`page` x `DropdownMenu`/`ContextMenu` x `React`/`Vue`/`Svelte`) | React 8/8, Vue 0/8, Svelte 0/8 (was skipped for Vue/Svelte) | React 8/8, Vue 8/8, Svelte 8/8 | Removed the non-React swipe skip; touch swipes outside modal menus close the menu without pressing behind controls across all three frameworks. |
| `menu-dialog.mjs` full matrix (macOS Chromium) | Swipe skipped on Vue/Svelte | React 350/362, Vue 350/362, Svelte 362/374 | Only failures are the 12 macOS right-press mouse/pen checks inside `Dialog`/`Sheet`/`AlertDialog` triggering native `selectstart` / `"Inside"` selection; all non-right-press checks pass. |

## Unverified

- Physical touchscreens and physical stylus hardware on iOS Safari and Android Chrome (verified via Chromium CDP touch/pointer simulation and Vitest DOM events).
- Linux CI (`ubuntu-latest`) run of `menu-dialog.mjs` and `overlay-defects.mjs` (will execute on the pull request via `.github/workflows/interaction-checks.yml`).

## Excluded

- Non-modal `Popover` and non-modal menus for Defects 2 and 3: they do not set `document.body.style.pointerEvents = "none"` or capture outside swipes as modal dismiss layers (covered by existing non-modal tests).
- Angular in the Chromium playground: `packages/angular` has no playground entry in `.claude/skills/verify/playground/main.ts` and is covered by its `Vitest` + `happy-dom` behavior suite (`ngc`, `overlay-behavior.test.ts`, `menu-behavior.test.ts`, `select-behavior.test.ts`).

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs select popover dropdown-menu context-menu` (Node v26.15.1, Vite 8.4.0).

| Component | Framework | Before (min / gzip) | After (min / gzip) | Delta (gzip) |
| --- | --- | --- | --- | --- |
| `select` | react | 11552 / 4326 | 12212 / 4602 | +276 |
| `select` | vue | 14650 / 5313 | 14650 / 5313 | 0 |
| `select` | svelte | 19037 / 6404 | 19037 / 6404 | 0 |
| `popover` | react | 4936 / 1948 | 5524 / 2238 | +290 |
| `popover` | vue | 6274 / 2450 | 6817 / 2682 | +232 |
| `popover` | svelte | 7494 / 2803 | 8101 / 3037 | +234 |
| `dropdown-menu` | react | 33116 / 11246 | 33116 / 11246 | 0 |
| `dropdown-menu` | vue | 19471 / 6139 | 20258 / 6399 | +260 |
| `dropdown-menu` | svelte | 23485 / 7136 | 23622 / 7186 | +50 |
| `context-menu` | react | 37552 / 12325 | 37552 / 12325 | 0 |
| `context-menu` | vue | 27689 / 7879 | 28476 / 8132 | +253 |
| `context-menu` | svelte | 30412 / 8770 | 30549 / 8813 | +43 |

## Commands

```bash
npm run build:tokens && npm run build:cli
(cd apps/docs && ../../node_modules/.bin/vitest run test/select.test.tsx test/select-touch.test.tsx test/popover.test.tsx test/popover-touch.test.tsx test/dropdown-menu.test.tsx test/dropdown-menu-touch.test.tsx test/dropdown-menu-layers.test.tsx test/context-menu.test.tsx test/no-references.test.ts test/registry-classes.test.ts)
npm run typecheck -w @werewolf-ui/docs
npm test -w @werewolf-ui/vue && npm test -w @werewolf-ui/svelte && npm test -w @werewolf-ui/angular
WW_CONCURRENCY=3 node .claude/skills/verify/playground/examples/overlay-defects.mjs
WW_CONCURRENCY=3 node .claude/skills/verify/playground/examples/menu-dialog.mjs react
WW_CONCURRENCY=3 node .claude/skills/verify/playground/examples/menu-dialog.mjs vue
WW_CONCURRENCY=4 node .claude/skills/verify/playground/examples/menu-dialog.mjs svelte
node scripts/measure-component.mjs select popover dropdown-menu context-menu
npm run check:comments && node packages/cli/scripts/pro-guard.mjs && node --test packages/cli/test/interaction-workflow.test.mjs
```
