# Slider interactions: evidence

Sphinx `slider` audit and shared interaction scenarios across React, Vue, Svelte, and Angular on branch `feat/sphinx-slider-scenarios`.

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `preserveThumbOrder` / `slider.swap` vs `slider.cross` | Should Slider add a public `preserveThumbOrder` prop to `components/slider.spec.json` and Vue/Svelte/Angular to block crossing when `minStepsBetweenThumbs = 0`, or keep the existing sorted/swap default? | Keep `components/slider.spec.json` public props unchanged. Audit across all 4 frameworks shows: React (`@radix-ui/react-slider`) defaults `preserveThumbOrder` to `false` (inherited via `ComponentProps`, also forwarded in `useAgentSlider`), while Vue (`SliderRoot` in the Vue primitive), Svelte (`Slider.svelte`), and Angular (`slider.ts`) have no `preserveThumbOrder` prop and always keep values sorted and swap the active thumb on crossing (`slider.swap`). Existing Angular behavior tests (`packages/angular/test/picker-behavior.test.ts`) also assert sorted crossing. `minStepsBetweenThumbs` enforces minimum thumb separation without crossing at the boundary across all 4 frameworks. Non-crossing with `minStepsBetweenThumbs = 0` (`slider.cross`) is excluded without a new public spec prop. |
| `slider.vertical` | Do horizontal arrow keys (`ArrowLeft`/`ArrowRight`) affect a vertical slider, or are they ignored? | All 4 web implementations (React `BACK_KEYS`, Vue `BACK_KEYS`, Svelte `BACK.vertical`, Angular `BACK.vertical`) follow WAI-ARIA APG Slider guidance where `ArrowUp`/`ArrowRight` step up and `ArrowDown`/`ArrowLeft` step down in vertical orientation. Scenarios test bottom-origin vertical axis behavior via `ArrowUp`, `ArrowDown`, `PageUp`, `Home`, `End`, and vertical pointer dragging. |
| `slider.rtl` (inherited `dir`) | How should Slider resolve RTL when `dir` is set on `documentElement` or an ancestor without passing a `dir` prop on `<Slider>`? | All 4 frameworks inherit ancestor/document `dir` dynamically via `MutationObserver` (reading explicit ancestor `[dir="ltr"],[dir="rtl"]` with `getComputedStyle` fallback so both Chromium and jsdom agree) while letting an explicit `dir` prop win. |

## Scenarios

`apps/docs/test/slider-scenarios.json` has 25 shared scenarios across keyboard, pointer, touch, RTL, vertical orientation, dynamic bounds, multi-thumb nearest/collision/`minStepsBetweenThumbs`/swap, controlled rejection (`hold`), and mid-drag disable/unmount. Angular runs the 24 scenarios matching `angularPlays` (excluding the `hold` scenario).

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 23 of 25 | 23 of 25 | 25 of 25 | 25 of 25 |
| Vue | 17 of 25 | 17 of 25 | 25 of 25 | 25 of 25 |
| Svelte | 21 of 25 | 21 of 25 | 25 of 25 | 25 of 25 |
| Angular | 20 of 24 | n/a | 24 of 24 | n/a |

## Automated DOM (`verify: dom`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `slider.keys` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.keys`) |
| `slider.min` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.min`) |
| `slider.large` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.large`) |
| `slider.steps` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.steps`) |
| `slider.rtl` | jsdom (React, Vue, Svelte, Angular) | Fail (0/4 on inherited `dir="rtl"`; explicit `dir` passed) | Pass (4/4) | `registry/werewolf/lib/direction.ts`, `registry/werewolf/ui/slider.tsx`, `registry/werewolf/vue/ui/slider/Slider.vue`, `registry/werewolf/svelte/ui/slider/Slider.svelte`, `registry/werewolf/angular/ui/slider.ts` |
| `slider.vertical` | jsdom (React, Vue, Svelte, Angular) | React, Svelte, Angular pass; Vue fail (thumb drag) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.vertical`) |
| `slider.adjust` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.adjust`) |
| `slider.origin` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/slider-scenarios.json` (`slider.origin`) |

## Automated Browser (`verify: browser`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `slider.drag` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | React, Svelte, Angular pass; Vue fail (thumb drag) | Pass (3/3 browser, 4/4 unit) | `node .claude/skills/verify/playground/examples/slider.mjs` |
| `slider.offset` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | React pass; Vue, Svelte, Angular fail (Svelte/Angular jumped on off-center thumb press; Vue thumb drag failed) | Pass (3/3 browser, 4/4 unit) | `Slider.svelte` / `slider.ts` `grabOffset` on thumb press; `Slider.vue` thumb-press priming |
| `slider.press` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.press`) |
| `slider.secondary` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.secondary`) |
| `slider.lock` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.lock`) |
| `slider.bounds` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.bounds`) |
| `slider.focus` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.focus`) |
| `slider.nearest` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.nearest`) |
| `slider.swap` | Chromium (Playwright) for React, Vue, Svelte; jsdom layout stub for Angular | React, Svelte, Angular pass; Vue fail (thumb drag) | Pass (3/3 browser, 4/4 unit) | `apps/docs/test/slider-scenarios.json` (`slider.swap`) |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `slider.announce` | Screen reader (VoiceOver / NVDA / JAWS) | Unit tests (`apps/docs/test/slider.test.tsx`, `packages/vue/test/slider.test.tsx`, `packages/svelte/test/slider.test.tsx`, `packages/angular/test/slider.test.tsx`) verify `role="slider"`, `aria-label`, `aria-labelledby`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`, and `aria-orientation`. | Live screen-reader phrasing and unit announcement order are not exercised. |
| `slider.range` | Screen reader (VoiceOver / NVDA / JAWS) | Multi-thumb scenarios verify updated `aria-valuenow` on both thumbs; `aria-valuemin`/`aria-valuemax` remain static `[min, max]`. | Screen-reader narration of constrained neighbor ranges is not exercised. |
| `slider.read-step` | Screen reader (VoiceOver / NVDA / JAWS) | `formatValue` sets `aria-valuetext` across all 4 frameworks (`slider.test.tsx`). | Live screen-reader announcement during large steps and endpoint clamping is not exercised. |
| `slider.thumb-name` | Screen reader (VoiceOver / NVDA / JAWS) | `thumbLabels` tests verify per-thumb `aria-label` across all 4 frameworks. | Screen-reader navigation order across thumbs in Safari/Firefox is not exercised. |
| Touch hardware | Physical touch / coarse-pointer device | Chromium CDP touch simulation (`touch: true`) passes across React, Vue, and Svelte (`slider.mjs`). | OS-specific touch scroll cancellation on real mobile devices is not exercised. |

## Excluded

| ID | Reason |
| --- | --- |
| `slider.cross` | `components/slider.spec.json`, Vue, Svelte, and Angular keep thumbs sorted and swap on crossing when `minStepsBetweenThumbs = 0` (`slider.swap`). Supporting `preserveThumbOrder` (`slider.cross` without `minStepsBetweenThumbs`) would require adding a new public prop across the spec and all non-React frameworks; `minStepsBetweenThumbs` collision blocking is tested instead. |
| `slider.push` | Neighbor-push mode is not part of `components/slider.spec.json` or any of the 4 Slider implementations. |
| `slider.readonly` | `components/slider.spec.json` and all 4 Slider implementations define `disabled`, not `readOnly`. |
| `slider.invalid` | `components/slider.spec.json` and all 4 Slider implementations have no `invalid` prop and do not project `aria-invalid` onto `[role="slider"]` thumbs. |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs slider` (Node `v26.15.1`, Vite `8.4.0`):

| Entry | Gzip before | Gzip after | Change |
| --- | ---: | ---: | ---: |
| React | 6,323 | 6,543 | +220 |
| Vue | 7,154 | 7,446 | +292 |
| Svelte | 8,527 | 8,765 | +238 |

All framework entries are within the 300 gzip-byte budget.

## Reproduce

```sh
npm ci
npm run build:tokens
npm run build:cli
node .claude/skills/verify/playground/examples/slider.mjs
node scripts/measure-component.mjs slider
(cd apps/docs && ../../node_modules/.bin/vitest run test/slider)
(cd packages/vue && ../../node_modules/.bin/vitest run test/slider)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/slider)
(cd packages/angular && ../../node_modules/.bin/vitest run test/slider)
```
