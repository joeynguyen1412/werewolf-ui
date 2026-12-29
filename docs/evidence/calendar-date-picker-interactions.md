# Calendar and DatePicker interaction scenarios: evidence

Scenario lists: `apps/docs/test/calendar-scenarios.json` (15 scenarios, 14 in Angular) and `apps/docs/test/date-picker-scenarios.json` (11 scenarios, 10 in Angular) covering applicable Sphinx `date-picker.*` and `date-range-picker.*` IDs plus controlled rejection (`hold`) and dynamic `minDate`/`maxDate` updates while open.

## Summary

| Component | Framework | Unit, base | Chromium, base | Unit, now | Chromium, now |
| --- | --- | ---: | ---: | ---: | ---: |
| Calendar | React | 14 of 15 | 14 of 15 | 15 of 15 | 15 of 15 |
| Calendar | Vue | 14 of 15 | 15 of 15 | 15 of 15 | 15 of 15 |
| Calendar | Svelte | 13 of 15 | 8 of 15 | 15 of 15 | 15 of 15 |
| Calendar | Angular | 13 of 14 | not run | 14 of 14 | not run |
| DatePicker | React | 9 of 11 | 9 of 11 | 11 of 11 | 11 of 11 |
| DatePicker | Vue | 9 of 11 | 9 of 11 | 11 of 11 | 11 of 11 |
| DatePicker | Svelte | 3 of 11 | 2 of 11 | 11 of 11 | 11 of 11 |
| DatePicker | Angular | 8 of 10 | not run | 10 of 10 | not run |

## Production JavaScript size in bytes

| Component | Entry | Gzip before | Gzip after | Change | Budget |
| --- | --- | ---: | ---: | ---: | ---: |
| Calendar | React | 3,816 | 4,104 | +288 | <= 300 |
| Calendar | Vue | 7,147 | 7,252 | +105 | <= 300 |
| Calendar | Svelte | 7,593 | 7,649 | +56 | <= 300 |
| DatePicker | React | 6,024 | 6,292 | +268 | <= 300 |
| DatePicker | Vue | 9,617 | 9,705 | +88 | <= 300 |
| DatePicker | Svelte | 10,299 | 10,428 | +129 | <= 300 |

Measured with `node scripts/measure-component.mjs calendar date-picker` (Node v26.15.1, Vite 8.4.0). Angular is not measured by this script.

## Decisions

- **date-range-picker.reverse**: Endpoints normalize into chronological order (`from <= to`). Picking a second date earlier than `from` sets it as `from` and moves the previous start to `to` (`components/calendar.spec.json`).
- **date-range-picker.single-day**: Allowed. Picking the same date twice creates a one-day range `{ from, to }`, and clicking that day a third time clears the range (`undefined`).
- **date-range-picker.disabled-span**: Blocked. Ranges never cross a disabled day (`excludeDisabled`); clicking across a disabled day discards the old start and starts a new range from the second click.
- **date-picker.resume**: By design (`components/date-picker.spec.json`), closing a `DatePicker` popover drops an uncommitted start-only draft so a form value is never start-only. Tested under `date-range-picker.escape`.

## Automated DOM (`verify: dom`)

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `date-picker.pick` (Calendar) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.days` (LTR) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.days` (RTL) | jsdom (R, V, S, A) + Chromium (R, V, S) | Fail 0/4 jsdom; fail R Chromium, pass V/S Chromium (React ignored document `dir`; V/S/A read `getComputedStyle` only) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.ends` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.range` (Calendar) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.readonly` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.name` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-range-picker.keyboard` (1 and 2 months) | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/A jsdom, R/V Chromium; fail S Chromium (`state_proxy_equality_mismatch` warning) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json`, `date-picker-scenarios.json` |
| `date-range-picker.reverse` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/A jsdom, R/V Chromium; fail S Chromium (`state_proxy_equality_mismatch`) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-range-picker.single-day` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/A jsdom, R/V Chromium; fail S Chromium (`state_proxy_equality_mismatch`) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-range-picker.disabled-span` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/A jsdom, R/V Chromium; fail S Chromium (`state_proxy_equality_mismatch`) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.restart` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass R/V/A jsdom, R/V Chromium; fail S Chromium (`state_proxy_equality_mismatch`) | Pass 4/4 jsdom, 3/3 Chromium | `calendar-scenarios.json` |
| `date-picker.range` (dynamic `minDate`/`maxDate` while open) | jsdom (R, V, S, A) + Chromium (R, V, S) | Same-month pass 4/4; fail 0/4 jsdom & 0/3 Chromium when new bounds excluded the open month (React rendered zero grids when `maxDate` moved earlier) | Pass 4/4 jsdom, 3/3 Chromium | `date-picker-scenarios.json` |
| `date-range-picker.clear` | jsdom (R, V, S, A) + Chromium (R, V, S) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `date-picker-scenarios.json` |
| Controlled rejection (`hold`) | jsdom (R, V, S) + Chromium (R, V, S) | Pass R/V; fail S (`own` fallback kept rejected pick when controlled `value` was `undefined`) | Pass 3/3 jsdom, 3/3 Chromium (Angular skipped by `angularPlays`) | `calendar-scenarios.json`, `date-picker-scenarios.json` |

## Automated Browser (`verify: browser`)

| ID | Environment | Baseline | Final | Evidence |
| --- | --- | --- | --- | --- |
| `date-picker.grid` | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass 4/4 jsdom, 3/3 Chromium | Pass 4/4 jsdom, 3/3 Chromium | `calendar.mjs` |
| `date-picker.open` | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass R/V/A; fail S (popover focus scope captured child day before trigger) | Pass 4/4 jsdom, 3/3 Chromium | `date-picker.mjs` |
| `date-picker.pick` (DatePicker) | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass R/V/A; fail S (focus lost to `body` on close) | Pass 4/4 jsdom, 3/3 Chromium | `date-picker.mjs` |
| `date-picker.callback` | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass R/V/A; fail S (focus lost to `body` on close) | Pass 4/4 jsdom, 3/3 Chromium | `date-picker.mjs` |
| `date-range-picker.escape` (standalone and inside Dialog) | Chromium (R, V, S) + jsdom (R, V, S, A) | Pass R/V/A; fail S (focus return and `state_proxy_equality_mismatch`) | Pass 4/4 jsdom, 3/3 Chromium | `date-picker.mjs` |

## Unverified

- **Angular in Chromium**: Angular has no browser playground runner in this repository; `DatePicker` and `Calendar` scenarios for Angular ran in jsdom unit tests with stubbed element bounding rects.
- **`date-picker.announce` (`verify: screen-reader`)**, **physical touch / coarse-pointer hardware**, **real OS IME**, and **Safari / Firefox**: not exercised in this run.

## Excluded

- **`date-picker.format`, `date-picker.invalid`, `date-picker.locale` (text entry), `date-picker.clear` (erase text), `date-picker.clamp`, `date-picker.end-first`, `date-picker.normalize`, `date-picker.recommit`, `date-range-picker.order`, `date-range-picker.parse-timezone`**: `DatePicker` renders a button trigger and a month grid popover with no editable text input fields.
- **`date-picker.timezone`, `date-picker.dst`**: Civil `Date` values and recurring event policies are outside the primitive calendar control.
- **`date-picker.controlled`**: `DatePicker` has no `open`, `defaultOpen`, or `onOpenChange` prop (`components/date-picker.spec.json`).
- **`date-picker.view`, `date-picker.months`, `date-picker.years`, `date-picker.view-limits`**: `Calendar` uses native `<select>` dropdowns in the caption rather than month or decade drill-down grid views.
- **`date-picker.preview`, `date-range-picker.preview`**: Range mode does not draw a hover preview band before the second click (`components/calendar.spec.json`).
