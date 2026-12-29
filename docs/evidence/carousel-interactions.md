# Carousel interactions: evidence

Sphinx `carousel` audit and shared interaction scenarios across React, Vue, Svelte, and Angular on branch `feat/sphinx-carousel`.

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `carousel.stride`, `carousel.initial` | Does `Carousel` support multiple visible slides per page or a configurable multi-slide `stride` prop? | No. `components/carousel.spec.json` defines `Carousel` as showing one slide at a time (`w-full min-w-0 shrink-0`), advancing by one slide per swipe/drag past the 48px distance threshold (or 16px flick at >= 0.4 px/ms), step button click, or arrow key. Multi-slide per-page stride (`carousel.stride` multi-slide mode) is excluded; single-slide swipe/drag stride is verified in both unit and Chromium suites. |
| `carousel.axis` | Should `Carousel` add a `vertical` orientation or wheel navigation? | No. `components/carousel.spec.json` defines a horizontal track with `touch-pan-y` so vertical page scrolling passes through. `carousel.axis` covers horizontal LTR and dynamic/inherited RTL (`dir="rtl"`) across keyboard arrows, step buttons, and drag polarity. |
| `carousel.pause` | Should `Carousel` support auto-rotation pause and resume? | Excluded. `components/carousel.spec.json` explicitly prohibits autoplay ("Don't autoplay. The reader moves the slides."). |
| `carousel.jump` | Should `Carousel` add an `instant` prop to skip transition animation? | Excluded. `components/carousel.spec.json` has no `instant` prop; direct jumps use indicator dots, `Home`/`End`, or controlled `index`. |
| `carousel.reveal` | Should Tab focus move into offscreen slides? | No. `components/carousel.spec.json` marks hidden slides `aria-hidden="true"` and `inert` so their controls leave the tab order; active slide inputs stay editable without drag hijacking (`carousel.editor`). |

## Scenarios

`apps/docs/test/carousel-scenarios.json` has 19 shared scenarios covering initial state, `inert` on hidden slides, routing, swipe/drag stride and flick, tiny-drag tap suppression, hold/reverse, container resize, loop wrap, non-looping limits, indicator roving keyboard focus, RTL direction, dynamic configuration, slide editor input, slide insertion, transition supersede, pointer edge cases, and controlled holding. Angular runs 18 scenarios (`angularPlays`, excluding controlled `hold`).

Baseline runs before any component changes uncovered five defects across all four frameworks:
1. `carousel.keys`: pressing `ArrowLeft`/`ArrowRight`/`Home`/`End` on an indicator dot updated `aria-current` and `tabindex` without moving roving focus to the newly current dot.
2. `carousel.axis`: `direction` was read only once on mount from `getComputedStyle`, so inherited `[dir="rtl"]` in jsdom and dynamic `dir` updates on `document.documentElement` or ancestors left track transforms and drag polarity in LTR.
3. `carousel.configure`: dynamic `boxDir` / ancestor `dir` changes did not update `direction` for track transforms or drag polarity (while `clampIndex` wrap semantics when `loop` is enabled are preserved per existing behavior tests).
4. `carousel.editor`: pointer drags starting inside `<input>`, `<textarea>`, `<select>`, or `[contenteditable]` inside a slide captured the pointer and set `data-dragging`, hijacking text selection.
5. `carousel.pointer`: a secondary finger (`isPrimary: false`) tapping during an active touch drag overwrote the active `drag` state.

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 14 of 19 | 15 of 19 + 3 of 4 browser | 19 of 19 | 19 of 19 + 4 of 4 browser |
| Vue | 14 of 19 | 15 of 19 + 3 of 4 browser | 19 of 19 | 19 of 19 + 4 of 4 browser |
| Svelte | 14 of 19 | 15 of 19 + 3 of 4 browser | 19 of 19 | 19 of 19 + 4 of 4 browser |
| Angular | 13 of 18 | n/a | 18 of 18 | n/a |

## Automated DOM (`verify: dom`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `carousel.initial` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/carousel-scenarios.json` (`carousel.initial`) |
| `carousel.limit` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/carousel-scenarios.json` (`carousel.limit`) |
| `carousel.wrap` | jsdom (React, Vue, Svelte, Angular) | Pass (4/4) | Pass (4/4) | `apps/docs/test/carousel-scenarios.json` (`carousel.wrap`) |
| `carousel.keys` | jsdom (React, Vue, Svelte, Angular) | Fail (0/4, focus stayed on previous dot) | Pass (4/4) | `apps/docs/test/carousel-scenarios.json` (`carousel.keys`) |
| `carousel.controlled` | jsdom (React, Vue, Svelte) | Pass (3/3) | Pass (3/3) | `apps/docs/test/carousel-scenarios.json` (`carousel.controlled`) |

## Automated Browser (`verify: browser`)

| ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `carousel.route` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `node .claude/skills/verify/playground/examples/carousel.mjs` |
| `carousel.stride` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel.mjs` (48px threshold, fast flick, touch swipe, wide 280px single-slide stride) |
| `carousel.tap` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.tap`) |
| `carousel.hold` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.hold`) |
| `carousel.resize` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel.mjs` (400px -> 240px mid-transition and 240px -> 520px mid-drag alignment) |
| `carousel.axis` | Chromium + jsdom (R, V, S, A) | Fail (0/3 browser, 0/4 unit; dynamic RTL left transform & drag in LTR) | Pass (3/3 browser, 4/4 unit) | `carousel.mjs` (RTL viewport/slide alignment) + `carousel-scenarios.json` (`carousel.axis`) |
| `carousel.configure` | Chromium + jsdom (R, V, S, A) | Fail in unit (0/4); Chromium check passed key/count only | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.configure`) |
| `carousel.editor` | Chromium + jsdom (R, V, S, A) | Fail (0/3 browser, 0/4 unit; pointer drag inside input set `data-dragging`) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.editor`) |
| `carousel.insert` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.insert`) |
| `carousel.supersede` | Chromium + jsdom (R, V, S, A) | Pass (3/3 browser, 4/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.supersede`) |
| `carousel.reveal` | Chromium (R, V, S) | Pass (3/3 browser) | Pass (3/3 browser) | `carousel.mjs` (Tab skips `inert` hidden slides; `.focus()` on `inert` control blocked) |
| `carousel.pointer` | Chromium + jsdom (R, V, S, A) | 2/3 per framework (`second finger tap` failed 0/3 browser, 0/4 unit) | Pass (3/3 browser, 4/4 unit) | `carousel-scenarios.json` (`carousel.pointer`) |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `carousel.gesture` | Physical touch / coarse-pointer device | Touch swipe scenarios pass under Chromium CDP touch emulation (`touch: true`), and `touch-pan-y` is applied on `carousel-viewport`. | Native mobile browser vertical scroll handoff and OS momentum physics are not exercised on real touch hardware. |
| `carousel.persist` | Carousel inside retained Dialog across reopen | Individual `Dialog` presence/state retention and `Carousel` controlled/uncontrolled state are verified separately. | Combined retained `Dialog` reopen with `Carousel` scroll/transform state is not exercised in a joint scenario. |
| `accessibility.semantic`, `accessibility.focus`, `accessibility.contrast` | Screen reader (VoiceOver / NVDA / JAWS) | Unit and Chromium suites verify `role="region"`, `aria-roledescription="carousel"`, `aria-live="polite"`, `aria-current="true"`, `aria-hidden="true"`, and `inert` on hidden slides. | Live screen-reader announcement phrasing across browsers is not exercised. |

## Excluded

| ID | Reason |
| --- | --- |
| `carousel.pause` | `components/carousel.spec.json` explicitly excludes autoplay ("Don't autoplay. The reader moves the slides."). |
| `carousel.jump` | `components/carousel.spec.json` defines no `instant` transition-skip prop. |
| `carousel.stride` (multi-slide page size) | `components/carousel.spec.json` shows one slide per page (`w-full min-w-0 shrink-0`) with a one-slide swipe/drag stride. |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs carousel` (Node `v26.15.1`, Vite `8.4.0`, budget `<= 300` gzip bytes per framework):

| Entry | Minified before | Gzip before | Minified after | Gzip after | Gzip delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 10,288 | 4,030 | 10,906 | 4,286 | +256 |
| Vue | 11,104 | 4,475 | 11,702 | 4,768 | +293 |
| Svelte | 12,009 | 4,569 | 12,564 | 4,807 | +238 |

## Reproduce

```sh
npm ci
npm run build:tokens
npm run build:cli
node scripts/measure-component.mjs carousel
node .claude/skills/verify/playground/examples/carousel.mjs
(cd apps/docs && ../../node_modules/.bin/vitest run test/carousel.test.tsx test/carousel-scenarios.test.tsx)
(cd packages/vue && ../../node_modules/.bin/vitest run test/carousel.test.tsx test/carousel-scenarios.test.ts)
(cd packages/svelte && ../../node_modules/.bin/vitest run test/carousel.test.tsx test/carousel-scenarios.test.ts)
(cd packages/angular && npm run compile && ../../node_modules/.bin/vitest run test/carousel.test.tsx test/carousel-scenarios.test.ts)
```
