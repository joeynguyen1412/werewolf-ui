# ColorPicker interaction scenarios: evidence

Scenario list: `apps/docs/test/color-picker-scenarios.json` (17 scenarios across 12 applicable Sphinx `color-picker.*` IDs + local form hidden input checks).

## Summary

| Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | ---: | ---: | ---: | ---: |
| React | 9 of 17 | 10 of 17 | 17 of 17 | 17 of 17 |
| Vue | 7 of 17 | 7 of 17 | 17 of 17 | 17 of 17 |
| Svelte | 9 of 17 | 10 of 17 | 17 of 17 | 17 of 17 |
| Angular | 5 of 17 | not run | 17 of 17 | not run |

## Production JavaScript size in bytes

| Entry | Gzip before | Gzip after | Change | Budget |
| --- | ---: | ---: | ---: | ---: |
| React | 14,632 | 14,912 | +280 | <= 300 |
| Vue | 18,068 | 18,308 | +240 | <= 300 |
| Svelte | 19,089 | 19,356 | +267 | <= 300 |

Measured with `node scripts/measure-component.mjs color-picker` (Node v26.15.1, Vite 8.4.0). Angular is not measured by this script.

## Decisions

- **color-picker.alpha**: No alpha channel in v1 (`components/color-picker.spec.json`); value is always a lowercase 6-digit hex string. Excluded.
- **color-picker.invalid**: `invalid` prop marks trigger (`aria-invalid="true"`), root (`data-invalid`), and content (`data-invalid`). Invalid typed hex sets `aria-invalid="true"` and alert `aria-describedby` on the hex field while leaving the committed color unchanged; choosing a preset, dragging area/hue, or external value change clears any stale invalid draft.
- **color-picker.disabled**: Disabling mid-drag immediately ends the active drag, commits the color reached so far once, ignores subsequent pointer moves, and does not resume if re-enabled before pointer release.
- **color-picker.reset**: Resetting the enclosing `<form>` restores the initial color and hidden input value when uncontrolled (Angular via `useFormReset`; React, Vue, Svelte via enclosing form `reset` listener).
- **form hidden input (local)**: `<input type="hidden">` holds only the last committed color (not uncommitted mid-drag previews) and carries `disabled` when the picker is disabled so disabled pickers do not submit.

## Automated DOM (`verify: dom`)

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `color-picker.toggle` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.hue` (S=0, B=0) | jsdom (R, V, S, A) + Chromium (R, V, S) | Fail 0/4 jsdom, 0/3 Chromium (`pointerdown` on hue bar did not prevent default focus move to PopoverContent or focus `hueThumb`) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.keep-hue` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/S, fail A (dangling teardown rAF from `panel` signal) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.parse` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/S, fail V (`v-on` bound `onPointerdown` instead of `pointerdown`), fail A (teardown timer) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.invalid` | jsdom (R, V, S, A) + Chromium (R, V, S) | Fail 0/4 jsdom & 0/3 Chromium (stale invalid hex draft kept after swatch pick; Angular missing `data-invalid` on content) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.swatch` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/S, fail A (teardown timer) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `color-picker.disabled` (attrs + mid-drag) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/S attrs, fail A (`data-disabled` missing on content); fail 0/4 jsdom & 0/3 Chromium mid-drag | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |
| `form hidden input` (local) | jsdom (R, V, S, A) + Chromium (R, V, S) | Fail 0/4 jsdom & 0/3 Chromium (R/V/S missing `disabled` on hidden input; A teardown timer) | Pass 4/4 jsdom, 3/3 Chromium | `color-picker-scenarios.json` |

## Automated Browser (`verify: browser`)

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `color-picker.plane` | Chromium (R, V, S) + jsdom w/ layout stub (R, V, S, A) | Pass R/S, fail V (0/1: `v-on` pointer event bug), fail A (teardown timer) | Pass 3/3 Chromium, 4/4 jsdom | `color-picker.mjs` |
| `color-picker.release` | Chromium (R, V, S) + jsdom w/ `leave`+`release` (R, V, S, A) | Pass R/S Chromium, fail V Chromium; fail 0/4 jsdom (`pointerup` on `document.body` outside bounds missed) | Pass 3/3 Chromium, 4/4 jsdom | `color-picker.mjs` |
| `color-picker.focus` (Tab + Escape + outside click) | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass 3/3 Chromium, 4/4 jsdom | Pass 3/3 Chromium, 4/4 jsdom | `color-picker.mjs` |
| `color-picker.callback` | Chromium (R, V, S) + jsdom (R, V, S, A) | Fail R/V/S jsdom (`focus()` ran after `apply()`); fail R/V Chromium (Radix/Reka `onCloseAutoFocus` reclaimed focus to trigger) | Pass 3/3 Chromium, 4/4 jsdom | `color-picker.mjs` |
| `color-picker.reset` | Chromium (R, V, S) + jsdom (R, V, S, A) | Fail R/V/S jsdom & Chromium (no form `reset` handler); pass A | Pass 3/3 Chromium, 4/4 jsdom | `color-picker.mjs` |

## Unverified

- **Angular in Chromium**: Angular has no browser playground runner in this repository; `verify: browser` checks for Angular ran only in jsdom with mocked `getBoundingClientRect` for `color-picker-area` and `color-picker-hue`.
- **Touch / coarse-pointer Sheet (`< 768px`)**, **screen readers** (VoiceOver / TalkBack / NVDA announcement of `aria-valuetext`), **physical OS IME**, and **Firefox / Safari** (`setPointerCapture` across browsers): not exercised in this run.

## Excluded

- **`color-picker.alpha`**: Werewolf ColorPicker does not support alpha/opacity in v1 (`components/color-picker.spec.json`); the value is always a 6-digit hex string.
