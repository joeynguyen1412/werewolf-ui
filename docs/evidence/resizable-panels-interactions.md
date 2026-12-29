# ResizablePanels interactions: evidence

Sphinx `splitter` scenarios · base `f465db87` · Node `v26.15.1` · Vite `8.4.0`

## Decisions

| ID / Topic | Question | Resolved rule |
| --- | --- | --- |
| `splitter.pointer-focus` | Should dragging/clicking a separator focus it without showing `:focus-visible`, and still prevent text selection across panels? | Yes. Remove `event.preventDefault()` and programmatic `focus()` from `pointerdown`, and apply `has-data-dragging:select-none` on `resizableGroupClassName` so native pointer focus keeps `:focus-visible` false while text selection stays suppressed during drags. |
| `splitter.pointer` | How should a second active pointer (e.g., second touch on handle) behave during an active drag? | Ignore new `pointerdown` presses while a drag is active, and check `pointer.pointerId` on `lostpointercapture` so a second finger lifting does not end the primary pointer's drag. |
| `splitter.pointer` (capture) | Must `pointercancel` explicitly release pointer capture in React and Angular? | Yes. Call `releasePointerCapture(pointerId)` inside `finish`/`end` (as Vue and Svelte already do) so cancellation ends capture immediately even on synthetic `pointercancel`. |

## Automated DOM

Shared scenario list: `apps/docs/test/resizable-panels-scenarios.json` (17 scenarios across all 7 `splitter.*` Sphinx IDs). jsdom stubs `ResizablePanelGroup`/`ResizableHandle` bounding boxes (400×200, scaled for nested panels) and `getComputedStyle(el).direction` from `[dir]` in `apps/docs/test/helpers/resizable-layout.ts`.

| Scenario ID | Environment | Baseline (raw / w/ dir stub) | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `splitter.resize` (3 scenarios) | jsdom (React, Vue, Svelte, Angular) | 3/3 pass | 3/3 pass | `apps/docs/test/resizable-panels-scenarios.test.tsx`, `packages/{vue,svelte,angular}/test/resizable-panels-scenarios.test.ts` |
| `splitter.pointer` (4 scenarios) | jsdom (React, Vue, Svelte, Angular) | 3/4 pass (`second finger` failed in all 4) | 4/4 pass | Same suites; active-pointer guard + `lostpointercapture` pointerId filter |
| `splitter.keyboard` (2 scenarios) | jsdom (React, Vue, Svelte, Angular) | 2/2 pass | 2/2 pass | Same suites; Tab, arrows, `keyboardStep`, Home/End, focus retention |
| `splitter.orientation` (3 scenarios) | jsdom (React, Vue, Svelte, Angular) | 3/3 pass | 3/3 pass | Same suites; `aria-orientation`, `aria-valuemin`/`max`/`now`, `data-orientation` |
| `splitter.nested` (1 scenario) | jsdom (React, Vue, Svelte, Angular) | 1/1 pass | 1/1 pass | Same suites; outer resize keeps inner `[30, 70]` and inner drag scales to resized container |
| `splitter.rtl` (2 scenarios) | jsdom (React, Vue, Svelte, Angular) | 0/2 raw (jsdom `[dir]` quirk) / 2/2 w/ dir stub | 2/2 pass | Same suites; RTL pointer drag and arrow keys |
| `splitter.pointer-focus` (2 scenarios) | jsdom (React, Vue, Svelte, Angular) | 0/2 pass (all 4 failed) | 2/2 pass | Same suites; pointer drag and click focus handle, arrow key resizes after release |

## Automated Browser

Chromium via Playwright (`node .claude/skills/verify/playground/examples/resizable-panels.mjs`) against `.claude/skills/verify/playground/examples/resizable-panels.{tsx,vue,svelte}` (React, Vue, Svelte).

| Scenario ID | Environment | Baseline | Final result | Evidence |
| --- | --- | --- | --- | --- |
| `splitter.resize` (3 scenarios) | Chromium (React, Vue, Svelte) | 3/3 pass | 3/3 pass | `resizable-panels.mjs` (`runScenarios`) |
| `splitter.pointer` (4 scenarios + narrow hit-area/capture check) | Chromium (React, Vue, Svelte) | 3/4 pass (`second finger` failed in all 3); browser capture-release failed in React | 4/4 pass + capture-release & total-width check pass in all 3 | `resizable-panels.mjs`: off-center press in `::before` hit area, `hasPointerCapture` true during drag and false after `pointercancel`, panels sum to group width |
| `splitter.keyboard` (2 scenarios) | Chromium (React, Vue, Svelte) | 2/2 pass | 2/2 pass | `resizable-panels.mjs` (`runScenarios`) |
| `splitter.orientation` (3 scenarios + cursor check) | Chromium (React, Vue, Svelte) | 3/3 pass + cursor check pass | 3/3 pass + cursor check pass | `resizable-panels.mjs`: `col-resize` in horizontal/RTL, `row-resize` in vertical |
| `splitter.nested` (1 scenario) | Chromium (React, Vue, Svelte) | 1/1 pass | 1/1 pass | `resizable-panels.mjs` (`runScenarios`) |
| `splitter.rtl` (2 scenarios) | Chromium (React, Vue, Svelte) | 2/2 pass | 2/2 pass | `resizable-panels.mjs` (`runScenarios`) |
| `splitter.pointer-focus` (2 scenarios + `:focus-visible`/selection checks) | Chromium (React, Vue, Svelte) | 0/2 pass + `:focus-visible` check failed (`focused: false`) | 2/2 pass + `{ focused: true, focusVisible: false, selection: "" }` + `Tab` gives `:focus-visible: true` | `resizable-panels.mjs` |

## Unverified

| ID / Surface | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `splitter.*` (Angular in real browser) | Real browser with Angular bundle | All 17 scenarios pass in Angular jsdom suite (`packages/angular/test/resizable-panels-scenarios.test.ts`); `has-data-dragging:select-none`, active-pointer guard, `lostpointercapture` pointerId filter, and `releasePointerCapture` mirror Vue/Svelte | Playground does not mount Angular scenes, so Chromium `:focus-visible` and CSS cursor are inferred from parity with Vue/Svelte |
| Physical touch hardware & AT | Physical touch device + VoiceOver/NVDA/JAWS | Touch pointer paths tested via Chromium CDP `Input.dispatchTouchEvent`; ARIA `role="separator"`, `aria-orientation`, `aria-controls`, `aria-value*` verified | Native mobile browser momentum/scroll-chaining and screen-reader announcements not exercised |

## Excluded

None — all 7 `splitter.*` scenarios from the Sphinx catalog apply to `ResizablePanels` and are covered.

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs resizable-panels` (budget: `<= 300` gzip bytes per framework):

| Framework | Minified before | Gzip before | Minified after | Gzip after | Gzip delta |
| --- | ---: | ---: | ---: | ---: | ---: |
| React | 9,512 | 3,842 | 9,773 | 3,927 | +85 |
| Vue | 10,919 | 4,308 | 10,923 | 4,315 | +7 |
| Svelte | 11,964 | 4,666 | 11,968 | 4,675 | +9 |

## Reproduce

```sh
npm run build:tokens && npm run build:cli
node scripts/measure-component.mjs resizable-panels
node .claude/skills/verify/playground/examples/resizable-panels.mjs
(cd apps/docs && npx vitest run test/resizable-panels)
(cd packages/vue && npx vitest run test/resizable-panels)
(cd packages/svelte && npx vitest run test/resizable-panels)
npm run compile -w @werewolf-ui/angular && (cd packages/angular && npx vitest run test/resizable-panels)
npm run check:comments
node --test packages/cli/test/interaction-workflow.test.mjs
```
