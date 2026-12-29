# OtpInput and Tokenizer interaction scenarios: evidence

Baseline recorded on unchanged `otp-input` and `tokenizer` sources off `origin/main` before any component fixes; final verification run after the last edit on `feat/sphinx-otp-tokenizer`.

## Summary

| Component | Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | --- | ---: | ---: | ---: | ---: |
| OtpInput | React | 6 of 7 | 8 of 9 | 7 of 7 | 9 of 9 |
| OtpInput | Vue | 6 of 7 | 8 of 9 | 7 of 7 | 9 of 9 |
| OtpInput | Svelte | 4 of 7 | 8 of 9 | 7 of 7 | 9 of 9 |
| OtpInput | Angular | 6 of 7 | not run | 7 of 7 | not run |
| Tokenizer | React | 5 of 7 | 6 of 8 | 7 of 7 | 8 of 8 |
| Tokenizer | Vue | 6 of 7 | 7 of 8 | 7 of 7 | 8 of 8 |
| Tokenizer | Svelte | 6 of 7 | 7 of 8 | 7 of 7 | 8 of 8 |
| Tokenizer | Angular | 7 of 7 | not run | 7 of 7 | not run |

## Production JavaScript size in bytes

Measured with `node scripts/measure-component.mjs otp-input tokenizer` (Node `v26.15.1`, Vite `8.4.0`). Angular is not measured by this script.

| Component | Entry | Minified before | Gzip before | Minified after | Gzip after | Gzip delta | Budget |
| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |
| `otp-input` | React | 7,624 | 2,976 | 7,645 | 2,983 | +7 B | <= 300 B |
| `otp-input` | Vue | 8,936 | 3,457 | 8,957 | 3,465 | +8 B | <= 300 B |
| `otp-input` | Svelte | 9,372 | 3,527 | 9,451 | 3,547 | +20 B | <= 300 B |
| `tokenizer` | React | 12,433 | 4,316 | 12,525 | 4,346 | +30 B | <= 300 B |
| `tokenizer` | Vue | 13,917 | 4,947 | 14,024 | 4,979 | +32 B | <= 300 B |
| `tokenizer` | Svelte | 15,789 | 5,259 | 15,804 | 5,266 | +7 B | <= 300 B |

## Defects found on base and minimal fixes

1. **`OtpInput` all-invalid paste deleted selected characters (`pin-input.paste`, `pin-input.filter`, all 4 frameworks):** When pasting text with no valid characters (such as `"abc-!"` in numeric mode) while a range was selected, `pasteValue()` computed `before + "" + after`, deleting the selected digits instead of rejecting the invalid paste, while clean pastes (`clean === text`) are intentionally left to the browser (`defaultPrevented === false`, covered by `input-fixes.test.*` and `shared-fixes.test.ts`). Updated `pasteValue()` across React, Vue, Svelte, and Angular to return `input.value` when `!clean`.
2. **`OtpInput` synchronous raw input reset on rejected characters (`pin-input.edit`, `pin-input.filter`, Svelte):** `OtpInput.svelte` deferred `target.value = code` to `queueMicrotask` even when `filterValue(...) === code`, leaving rejected or overflow characters in `input.value` immediately after an `input` event. Reset `target.value = code` synchronously when `next === code`, keeping the `queueMicrotask` guard only for controlled parent holds.
3. **`Tokenizer` disabled hidden inputs submitted with form (`tags-input.submit`, React, Vue, Svelte):** Hidden `<input type="hidden">` elements lacked `disabled`, so a disabled `Tokenizer` still included its tags in `FormData` (Angular already set `[disabled]="disabled()"`). Added `disabled` to hidden inputs in React, Vue, and Svelte.
4. **`Tokenizer` duplicate-value list keys (`tags-input.duplicates`, React, Vue):** Keying `<Token>` and hidden inputs solely by tag string triggered duplicate-key console errors when a parent passed repeated values such as `["a", "a"]` (Svelte and Angular already disambiguated repeated items). Keyed repeated occurrences with their index (`values.indexOf(v) === i ? v : "${v}\0${i}"`).

## Decisions

| ID | Question | Resolved rule |
| --- | --- | --- |
| `pin-input.paste` | How should `OtpInput` handle clean-character paste vs formatted paste and all-invalid selection paste? | Clean pastes (`clean === text`) stay un-prevented so the browser handles native `maxlength` truncation and undo (`input-fixes.test.*`); formatted pastes are sanitized and clamped via `pasteValue()`, and all-invalid pastes (`!clean`) return `input.value` so selected characters are not deleted. |
| `pin-input.edit` / `onComplete` | When does `onComplete` fire? | Once per transition from a partial code (`length - 1` or fewer) to a full code (`length`). Initial full values, same-length replacements, overflow typing, invalid characters, and parent re-renders do not refire it; deleting a character and refilling fires it once again (`components/otp-input.spec.json`). |
| `tags-input.escape` | Does `Tokenizer` highlight a tag for two-step deletion on `Backspace` or clear draft text on `Escape`? | No. `Backspace` on an empty input immediately removes the last token (`components/tokenizer.spec.json`), `Delete` never removes tokens, and `Escape` neither leaves stale deletion state nor swallows `Escape` from an enclosing `Dialog`. |
| `tags-input.leave` / blur | Should blurring `Tokenizer` auto-commit uncommitted draft text? | No. Only `Enter` and `,` commit tokens (`components/tokenizer.spec.json`). Blurring leaves uncommitted draft text in the input without adding a token or submitting it in `FormData`, and clicking a token remove button preserves draft text and returns focus to the input. |
| `tags-input.duplicates` | How are duplicate entries handled? | Interactive `Enter` and comma entry trims whitespace and rejects duplicates (`values.includes(next)`), leaving the draft in the input for editing. Parent-supplied controlled arrays with repeats render with unique keys without crashing or logging key warnings. |
| `tags-input.paste` | Does pasting comma-separated text auto-split into tokens? | No. `Tokenizer` has no paste-splitting prop (`components/tokenizer.spec.json`); pasted text remains a plain draft until confirmed with `Enter` or `,`. |

## Automated DOM (`verify: dom`)

Environment: `jsdom` via Vitest (`apps/docs/test/{otp-input,tokenizer}-interactions.test.tsx`, `packages/{vue,svelte,angular}/test/{otp-input,tokenizer}-interactions.test.ts`).

| ID | Scenario | Baseline (R / V / S / A) | Final (R / V / S / A) | Evidence |
| --- | --- | --- | --- | --- |
| `pin-input.paste` | Formatted and unformatted paste from start, middle, and selection; readOnly guard | Fail / Fail / Fail / Fail | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `pin-input.edit` | Repeated characters and overflow capping keep one character per slot | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `pin-input.filter` | Disallowed characters in numeric and alphanumeric modes neither advance nor complete | Pass / Pass / Fail / Pass | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `pin-input.remove` | Backspace and middle deletion compact without holes or underflow | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `pin-input.sync` | Controlled updates, reset, and rejection keep DOM value and slots aligned | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `pin-input.edit` + `pin-input.paste` | `onComplete` idempotency across mount, rerenders, overflow, invalid input, and refill | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `otp-input-interactions.test.*` |
| `tags-input.add` | Enter and comma trim, add once, empty draft, and keep focus | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.escape` | Escape, blur, click editor, and Delete never remove a stale tag | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.leave` | Blur leaves draft uncommitted; remove button keeps draft and returns focus | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.duplicates` | Duplicate rejection across Enter, comma, whitespace, and controlled duplicate keys | Fail / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.paste` | Pasting text inserts plain draft until Enter or comma commit | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.submit` | Form `FormData` matches added, removed, cleared, and disabled states in order | Fail / Fail / Fail / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |
| `tags-input.remove` + `tags-input.flags` + `tags-input.clear` | Backspace on empty vs draft, focus-then-disable, controlled clear and hold | Pass / Pass / Pass / Pass | Pass / Pass / Pass / Pass | `tokenizer-interactions.test.*` |

## Automated Browser (`verify: browser`)

Environment: Headless Chromium via Playwright (`.claude/skills/verify/playground/examples/{otp-input,tokenizer}.mjs` against `.{tsx,vue,svelte}` scenes).

| ID | Scenario | Baseline (R / V / S) | Final (R / V / S) | Evidence |
| --- | --- | --- | --- | --- |
| `pin-input.paste` (start, formatted, clean overflow, middle caret, alphanumeric, readOnly) | Paste sanitation and capacity clamping across 3 scenes | 2/3 / 2/3 / 2/3 | 3/3 / 3/3 / 3/3 | `otp-input.mjs` |
| `pin-input.edit` | Repeated typing and overflow capping | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `pin-input.filter` | Invalid characters in numeric and alphanumeric modes | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `pin-input.remove` | Backspace compaction without underflow | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `pin-input.sync` | Controlled hold and accept keeps DOM value and `onComplete` aligned | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `pin-input.edit` + `pin-input.paste` | `onComplete` idempotency across rerenders, overflow, and refill | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `pin-input.return` + `pin-input.click` + `pin-input.submit` + `pin-input.rtl` | Single tab stop, click focus, `required` form validation and submit, RTL layout | Pass / Pass / Pass | Pass / Pass / Pass | `otp-input.mjs` |
| `tags-input.add` | Real keyboard Enter and comma commit, focus retention, and `max` readonly cap | Pass / Pass / Pass | Pass / Pass / Pass | `tokenizer.mjs` |
| `tags-input.escape` | Escape with draft inside enclosing `Dialog`, click editor, and `Delete` | Pass / Pass / Pass | Pass / Pass / Pass | `tokenizer.mjs` |
| `tags-input.leave` | Tab blur leaves draft uncommitted; remove button keeps draft and returns focus; `Shift+Tab` | Pass / Pass / Pass | Pass / Pass / Pass | `tokenizer.mjs` |
| `tags-input.duplicates` | Duplicate rejection and controlled duplicate array rendering without console errors | 1/2 / 2/2 / 2/2 | 2/2 / 2/2 / 2/2 | `tokenizer.mjs` |
| `tags-input.paste` | Pasting comma text inserts plain draft until Enter | Pass / Pass / Pass | Pass / Pass / Pass | `tokenizer.mjs` |
| `tags-input.submit` | Real `<form>` submission via Enter and button across add, remove, disabled, and clear | Fail / Fail / Fail | Pass / Pass / Pass | `tokenizer.mjs` |
| `tags-input.remove` + `tags-input.flags` | Controlled hold, Backspace removal, and focus-then-disable | Pass / Pass / Pass | Pass / Pass / Pass | `tokenizer.mjs` |

## Unverified

| ID | Required environment | Partial evidence | Remaining risk |
| --- | --- | --- | --- |
| `pin-input.hints` | Mobile touch keyboard on iOS Safari and Android Chrome | Verified `inputMode="numeric"` / `"text"` and `autoComplete="one-time-code"` in DOM and Chromium | Virtual keyboard key-type and next/done affordance vary across mobile OS keyboards |
| `pin-input.autofill` | Real SMS OTP autofill suggestion on iOS and Android | Verified single `<input autocomplete="one-time-code">` receives full-code `input` events and triggers `onComplete` once | Platform SMS suggestion popup behavior outside synthetic `input` events not exercised |
| Angular in Chromium | Real Angular browser runner | Verified Angular `ngc` compile and jsdom suites (14/14 new interaction tests + existing parity tests) | No Angular Chromium playground runner exists in this repository |
| Safari / Firefox / screen readers | Desktop Safari, Firefox, VoiceOver, NVDA | Verified Chromium and jsdom ARIA attributes | Browser-specific selection/paste quirks in Safari/Firefox and spoken announcements not exercised |

## Excluded

| ID | Reason |
| --- | --- |
| `pin-input.navigate` (per-slot focus) | `OtpInput` renders one real `<input>` over `aria-hidden` visual slots (`components/otp-input.spec.json`) rather than one input per digit; arrow keys move the native text caret inside that single input. |
| `pin-input.blur` | `OtpInput` has no auto-blur (`blurOnComplete`) prop (`components/otp-input.spec.json`); focus remains in the input upon completion. |
| `pin-input.auto-submit` | `OtpInput` has no `autoSubmit` prop (`components/otp-input.spec.json`); callers verify or submit in `onComplete`. |
| `tags-input.edit` | `Tokenizer` has no inline tag editing mode (`components/tokenizer.spec.json`); tags are immutable pills with remove buttons. |
| `tags-input.arrows` | `Tokenizer` uses standard `Tab` navigation across `token-remove` buttons and the input (`components/tokenizer.spec.json`), with no arrow-key tag traversal or hidden tags. |
| `tags-input.clear` (built-in clear button) | `Tokenizer` has no built-in clear-all button (`components/tokenizer.spec.json`); clearing via controlled `value={[]}` or removing tokens is covered under `tags-input.remove`. |

## Commands

```bash
npm run build:tokens
npm run build:cli
(cd apps/docs && npx vitest run test/otp-input.test.tsx test/otp-input-interactions.test.tsx test/tokenizer.test.tsx test/tokenizer-interactions.test.tsx test/interaction-scenarios.test.ts test/no-references.test.ts test/component-tested-line.test.tsx test/home-behavior.test.tsx test/registry-classes.test.ts)
npm run typecheck -w @werewolf-ui/docs
npm test -w @werewolf-ui/vue
npm test -w @werewolf-ui/svelte
npm test -w @werewolf-ui/angular
node .claude/skills/verify/playground/examples/otp-input.mjs
node .claude/skills/verify/playground/examples/tokenizer.mjs
node scripts/measure-component.mjs otp-input tokenizer
npm run check:comments
node packages/cli/scripts/pro-guard.mjs
node --test packages/cli/test/interaction-workflow.test.mjs
```
