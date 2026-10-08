# Calendar and DatePicker range selection: design

Date: 2026-10-08. Status: approved by Chief of Staff (2026-10-08) as written; implemented in `feat/calendar-range`, pending review. Additions after approval are listed under "Changes during the build" at the end.

## Goal

Calendar and DatePicker can pick a range of dates (a start and an end) as well as one date. This is the `mode` row (P2) of backlog item 24, plus `numberOfMonths` (P3). Calendar and DatePicker stay two components with two docs pages (split on 2026-10-08).

## Decisions taken in chat (2026-10-08)

- One prop, `mode="single" | "range"`, on both Calendar and DatePicker. No new component names.
- `numberOfMonths` prop, default 1. Two months sit side by side from the `sm` breakpoint and stack below it.
- After a complete range, the next click starts a new range: the clicked day becomes the new start and the end is cleared. One exception: clicking the day of a one-day range clears it.

## Scope

In:
- `registry/werewolf/ui/calendar.tsx`: `mode`, the range value type, the range classes, `numberOfMonths` layout.
- `registry/werewolf/ui/date-picker.tsx`: `mode`, `numberOfMonths`, the range trigger text, the range draft (below).
- `components/calendar.spec.json`, `components/date-picker.spec.json`: new props, the `range` part, a11y notes, guidelines, examples.
- `apps/docs/lib/previews.ts`: `mode` and `numberOfMonths` controls; `mode` is left out of Variants (both values look the same with nothing picked).
- `apps/docs/lib/usage.ts`: drop the "no range" line from both components.
- Tests: `apps/docs/test/calendar.test.tsx`, `apps/docs/test/date-picker.test.tsx`, `apps/docs/test/component-pages.test.tsx`.
- `docs/DECISIONS.md`, `docs/component-backlog.md` (mark `mode` and `numberOfMonths` done).

Out:
- Minimum and maximum range length (nights). Planned, P3.
- Preset ranges ("Last 7 days"). Planned.
- `clearable`, `size`, `invalid` on DatePicker (still P2, separate PR).
- New public tokens. None are needed.
- Changes to the spec schema or to `apps/docs/lib/spec.ts`. The `range` part already exists (Slider uses it).

## API

```ts
// DateRange comes from the date library and is re-exported from calendar.tsx: { from: Date | undefined; to?: Date }

type CalendarSingle = {
  mode?: "single"
  value?: Date
  defaultValue?: Date
  onValueChange?: (date: Date | undefined) => void
}
type CalendarRange = {
  mode: "range"
  value?: DateRange
  defaultValue?: DateRange
  onValueChange?: (range: DateRange | undefined) => void
}
// Shared: disabled, minDate, maxDate, locale, weekStartsOn, numberOfMonths
type CalendarProps = DayPickerRest & Shared & (CalendarSingle | CalendarRange)
type DatePickerProps = Shared & (CalendarSingle | CalendarRange) & { placeholder?: string; modal?: boolean } & ButtonRest
```

- `mode` defaults to `"single"`, so every existing call keeps its types and behavior.
- The union narrows on `mode`: `<Calendar mode="range" onValueChange={(range) => ...} />` gets a `DateRange`. A `Date` value with `mode="range"` is a type error.
- `calendar.tsx` exports `DateRange`, so app code imports it from the component, not from the date library.
- The explicit-undefined rule stays: an omitted `value` means internal state, `value={undefined}` means a controlled empty selection.

## Selection behavior

```mermaid
stateDiagram-v2
  [*] --> Empty
  Empty --> StartOnly: click day d (from = d)
  StartOnly --> Complete: click day e (from = min(d, e), to = max(d, e))
  StartOnly --> Complete: click d again (one-day range, from = to = d)
  Complete --> StartOnly: click any day f (from = f, to cleared)
  Complete --> Empty: click the day of a one-day range
```

- Built on the date library's range mode with `resetOnSelect`, so the first click never makes a complete range by itself.
- A range never spans a disabled day (`excludeDisabled` is always on, not a prop). If the second click would cover a disabled day, that click starts a new range instead. Booking and availability screens need this; a report filter rarely has disabled days, so it costs nothing there.
- Calendar calls `onValueChange` on every click, including the start-only step, so an inline screen can say "Now pick the end date".

## DatePicker in range mode

```mermaid
sequenceDiagram
  actor U as User
  participant T as Trigger
  participant P as Popover + Calendar
  participant A as App (onValueChange)
  U->>T: Enter / click
  T->>P: open, focus the start day (or today)
  U->>P: click start
  Note over P: draft = { from }, nothing sent to the app
  U->>P: click end
  P->>A: onValueChange({ from, to })
  P->>T: close, focus returns to the trigger
  Note over U,P: Escape with only a start: the draft is dropped, value unchanged
```

- While the popover is open, DatePicker keeps a draft. It calls `onValueChange` only with a complete range, or with `undefined` when the user clears a one-day range. A form value is therefore always empty or complete, never start-only.
- Closing the popover (Escape, outside click) with a start-only draft drops the draft. The trigger keeps the previous value.
- Opening shows the month of `value.from`, or today.
- Trigger text: `Nov 3, 2026 – Nov 14, 2026` (the `PP` long-date format for each end, joined by an en dash with spaces), in the caller's locale. A one-day range shows one date. Single mode keeps `PPP`.
- The dialog name stays `aria-label` or the placeholder.

## Visual

| Day | Fill | Text | Corners | Hover / pressed |
| --- | --- | --- | --- | --- |
| Single pick | `color-accent` | `color-text-on-accent` | `radius-element` | `overlay-*-on-accent` |
| Range start / end | `color-accent` | `color-text-on-accent` | rounded on the outer side, square toward the band | `overlay-*-on-accent` |
| One-day range | `color-accent` | `color-text-on-accent` | `radius-element` | `overlay-*-on-accent` |
| Range middle | `color-accent-muted` | `color-text-on-muted` | square (a continuous band) | neutral `overlay-hover` / `overlay-pressed` |

- All these tokens exist in `alias.json`. `color-accent-muted` is not a solid, so its text is `color-text-on-muted` (AGENTS.md rule).
- The band wraps at the end of a week row; each row's band is square at both ends except where a range end sits.
- Today keeps its underline on every fill.

Implementation note: in single mode the cell's fill comes from `aria-selected:` as today. In range mode every day in the range has `aria-selected`, so the range fills come from the date library's `range_start`, `range_middle` and `range_end` modifier classes instead, and the range-mode day class drops the `aria-selected:` fill. That keeps each fill at one specificity, with no override fight. The date library also sets `data-selected` on every day in the range, so the day button's `[[data-selected]_&]:` on-accent overlays must go in range mode too; otherwise the muted middle band would get on-accent overlays. The range end buttons get the on-accent overlays from a data attribute set by a thin `DayButton` wrapper (the date library's own `DayButton` inside, so focus handling is unchanged).

## Spec changes

`calendar.spec.json`:
- Props: `mode` (enum `single`, `range`, default `single`), `numberOfMonths` (number, default 1). `value`, `defaultValue`, `onValueChange` descriptions cover both shapes.
- Anatomy: `range`, "A day between the two ends of a range; the cells form one band."
- Tokens: `base.range` = `background-color: color-accent-muted`, `color: color-text-on-muted`. The ends reuse the `selected` item bindings.
- a11y notes: every day in the range has `aria-selected`; the ends differ from the middle by fill and shape, and the trigger (DatePicker) and caption text name the dates, so the state never relies on color alone.
- Guidelines: drop "Don't build a range picker" and "Don't show two calendars"; add "Use two months for ranges that often cross a month" and "Don't use a range for one date".
- Example: "A range" (`<Calendar mode="range" numberOfMonths={2} />`).

`date-picker.spec.json`: `mode`, `numberOfMonths`, the draft rule in a11y notes, an example "Booking dates" (`<DatePicker mode="range" numberOfMonths={2} placeholder="Check-in to check-out" />`).

## Tests

Calendar:
- Range clicks: first click gives `{ from }`, second gives `{ from, to }` in order (also when the second day is earlier), third click starts a new range, a one-day range clears on a second click.
- A second click across a disabled day starts a new range.
- Middle cells carry the `range` classes and `aria-selected`; ends carry the accent fill.
- `numberOfMonths={2}` renders two grids; arrow keys cross from the first month into the second.
- Types: `mode="range"` narrows `value` and `onValueChange` to `DateRange`; no mode keeps `Date`.
- Spec binding test covers the `range` part.

DatePicker:
- Range: popover stays open after the start, closes after the end, sends one `onValueChange` with both ends.
- Escape with only a start sends nothing and keeps the previous value.
- Trigger text for a complete range and a one-day range.
- Controlled empty range waits for the parent, like single mode.

Docs: Calendar and DatePicker previews have `mode` and `numberOfMonths` controls; `mode` is not in Variants.

## Risks

- The date library's range API (`resetOnSelect`, `excludeDisabled`, modifier class names) is specific to its current major version. The registry pins that major; tests cover the behavior, so a breaking minor would show up.
- Two months below `sm` stack and make the popover tall. The default stays one month; the guidelines say to use two only where ranges often cross a month.

## Changes during the build

- Range end names (team review, 2026-10-08): the start and end day buttons add "start of range" and "end of range" to their accessible names. The date library names every day button with `aria-label`, which wins over any text inside the button, so the words join that label instead of an sr-only span. A one-day range gets both words. `rangeStartLabel` and `rangeEndLabel` on Calendar (passed through by DatePicker) replace the English defaults, since Calendar takes a locale.
- A start without an end (the first click in an inline Calendar) is drawn like a single pick (`color-accent`, `radius-element`) through a custom modifier, because the date library sets the range end modifiers only once both ends exist.
- The months row uses `gap-xl` between months.
