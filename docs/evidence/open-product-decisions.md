# Open product decisions: ScrollArea chaining, NumberInput empty with min > 0, TimePicker boundary clamping

Settles three open Sphinx product decisions across React, Vue, Svelte, and Angular on branch `feat/sphinx-open-product-decisions`.

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `scroll-area.chaining` | Contain overscroll inside a nested scrollable viewport or allow scroll chaining to the parent? | Contain overscroll by default (`overscroll-contain` on `[data-slot="scroll-area-viewport"]`) so reaching a scroll boundary does not chain-scroll the outer page. Documented in `components/scroll-area.spec.json` and applied across all 4 web frameworks. |
| `number-input.empty` | When `min > 0`, does clearing the field and blurring keep `null` or restore a value? | Keeps `null` (unset) and an empty display, matching existing clear behavior. Two explicit `min > 0` scenarios (`value: 5, min: 1` and `value: 5, min: 1, max: 10`) added to `apps/docs/test/number-input-editing-scenarios.json`; all 4 frameworks already preserved `null` without clamping on blur. |
| `time-picker.wrap` | At the lower or upper boundary (`00`/`23` hours, `00`/`55` minutes), do ArrowUp and ArrowDown clamp or wrap/carry? | Clamp at the boundary without wrapping or carrying between columns (`ArrowUp` at `00` stays `00`, `ArrowDown` at `23` or `55` stays at the upper bound, matching `moveIndex` `loop: false`). Documented in `components/time-picker.spec.json` and tested across all 4 web frameworks. |

## Automated DOM (`verify: dom`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `scroll-area.chaining` | jsdom (React, Vue, Svelte, Angular) | `scroll-area.test.tsx`: 11/11; Vue `disclosure.test.tsx`: 17/17; Svelte `disclosure.test.tsx`: 32/32; Angular `interactions.test.ts`: 43/43, `disclosure.test.tsx`: 28/28 (viewport lacked `overscroll-contain`) | `scroll-area.test.tsx`: 12/12; Vue `disclosure.test.tsx`: 18/18; Svelte `disclosure.test.tsx`: 33/33; Angular `interactions.test.ts`: 44/44, `disclosure.test.tsx`: 28/28 | `apps/docs/test/scroll-area.test.tsx`, `packages/vue/test/disclosure.test.tsx`, `packages/svelte/test/disclosure.test.tsx`, `packages/angular/test/interactions.test.ts` |
| `number-input.empty` | jsdom (React, Vue, Svelte, Angular) | `number-input-editing`: 42/42 in React, Vue, Svelte; Angular `number-input-scenarios`: 113/113 (no `min > 0` clear scenario) | `number-input-editing`: 44/44 in React, Vue, Svelte; Angular `number-input-scenarios`: 115/115 | `apps/docs/test/number-input-editing-scenarios.json` (`number-input.empty` scenarios), `apps/docs/test/number-input-editing.test.tsx`, `packages/vue/test/number-input-editing.test.ts`, `packages/svelte/test/number-input-editing.test.ts`, `packages/angular/test/number-input-scenarios.test.ts` |
| `time-picker.wrap` | jsdom (React, Vue, Svelte, Angular) | React `time-picker.test.tsx`: 11/11; Vue: 8/8; Svelte: 8/8; Angular: 5/5 (no explicit `00`/`23` and `00`/`55` `time-picker.wrap` boundary test across all 4) | React: 12/12; Vue: 9/9; Svelte: 9/9; Angular: 6/6 | `apps/docs/test/time-picker.test.tsx`, `packages/vue/test/time-picker.test.tsx`, `packages/svelte/test/time-picker.test.tsx`, `packages/angular/test/time-picker.test.tsx` |

## Automated Browser (`verify: browser`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `number-input.empty` | Chromium (Playwright) for React, Vue, Svelte | `number-input.tsx`: 42/42, `number-input.vue`: 42/42, `number-input.svelte`: 42/42 | `number-input.tsx`: 44/44, `number-input.vue`: 44/44, `number-input.svelte`: 44/44 | `node .claude/skills/verify/playground/examples/number-input-editing.mjs` |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `scroll-area.chaining` | Real browser wheel and physical touch / coarse-pointer device with nested scrollable ancestor | Unit tests verify `overscroll-contain` (`overscroll-behavior: contain`) is present on `[data-slot="scroll-area-viewport"]` in all 4 frameworks and resolves in Tailwind CSS (`registry-classes.test.ts`) | Browser-specific scroll chaining quirks (for example iOS Safari rubber-banding when content does not overflow) are not exercised by jsdom class checks |
| `number-input.empty` | Angular real-browser run; physical mobile keyboards / IME | Angular unit suite passes 115/115; React, Vue, and Svelte pass 44/44 in Chromium | Mobile virtual keyboard clear behavior (empty input events on Android/iOS) is not exercised |
| `time-picker.wrap` | Real browser and screen reader (VoiceOver / NVDA) | Unit suites in React, Vue, Svelte, and Angular verify `ArrowUp` at `00` and `ArrowDown` at `23` and `55` stay clamped in jsdom | Screen reader announcements at column boundaries are not exercised |

## Excluded

| ID | Reason |
| --- | --- |
| `time-picker.wrap` (native iOS / Android wheels) | Native `WerewolfTimePicker` uses platform wheel pickers whose boundary behavior is owned by SwiftUI `Picker` and Compose sheet controls, not keyboard arrow-key listbox navigation (`components/time-picker.spec.json` marks `ArrowUp / ArrowDown` in `native.deferred.keyboard`). |
| `number-input.empty` (Angular Chromium playground) | The Chromium playground in `.claude/skills/verify/playground/examples/number-input-editing.mjs` covers React, Vue, and Svelte; Angular scenario coverage runs in `packages/angular/test/number-input-scenarios.test.ts`. |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs scroll-area number-input time-picker` (Node `v26.15.1`, Vite `8.4.0`):

| Component | Entry | Gzip before | Gzip after | Change |
| --- | --- | ---: | ---: | ---: |
| `scroll-area` | React | 2,203 | 2,208 | +5 |
| `scroll-area` | Vue | 2,453 | 2,458 | +5 |
| `scroll-area` | Svelte | 2,466 | 2,471 | +5 |
| `number-input` | React | 8,777 | 8,777 | 0 |
| `number-input` | Vue | 9,706 | 9,706 | 0 |
| `number-input` | Svelte | 10,388 | 10,388 | 0 |
| `time-picker` | React | 4,617 | 4,617 | 0 |
| `time-picker` | Vue | 5,148 | 5,148 | 0 |
| `time-picker` | Svelte | 5,398 | 5,398 | 0 |

All framework entries are well within the 300 gzip-byte budget.

## Reproduce

```sh
npm ci
npm run build:tokens
npm run build:cli
node .claude/skills/verify/playground/examples/number-input-editing.mjs
node scripts/measure-component.mjs scroll-area number-input time-picker
npm run check:comments
npm run verify
```
