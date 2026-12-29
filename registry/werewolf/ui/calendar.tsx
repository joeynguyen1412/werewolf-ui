"use client"

import * as React from "react"
import { DayButton, DayPicker, NextMonthButton, PreviousMonthButton, type DateRange, type DayButtonProps } from "react-day-picker"
import { addYears, endOfMonth, endOfYear, startOfMonth, startOfYear, type Locale } from "date-fns"
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronUp } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/calendar.spec.json. A thin month grid: a caption row with the previous and next
// month buttons over it, month and year selects in the caption, a row of weekday names, then the weeks of days.
// Picks one date, or a range with mode range.
const calendarRootClassName = "relative w-fit p-md font-sans text-text-primary"

// Several months sit side by side from sm and stack below it.
const calendarMonthsClassName = "flex flex-col gap-xl sm:flex-row"

// A month paged in with the previous or next button starts faded out and spacing-lg toward the side it comes from
// (data-paging, set for one frame), then settles into place over duration-medium with ease-enter. It only fades under
// reduced motion. Paging from the keyboard changes the month at once.
const calendarMonthClassName = [
  "flex flex-col gap-sm",
  "transition-[opacity,translate] duration-medium ease-enter data-paging:transition-none data-paging:opacity-0",
  "motion-safe:ltr:data-[paging=next]:translate-x-(--spacing-lg) motion-safe:ltr:data-[paging=previous]:-translate-x-(--spacing-lg)",
  "motion-safe:rtl:data-[paging=next]:-translate-x-(--spacing-lg) motion-safe:rtl:data-[paging=previous]:translate-x-(--spacing-lg)",
].join(" ")

// The caption row; the navigation buttons are laid over it, from edge to edge of the padding.
const calendarCaptionClassName = "flex h-element-md items-center justify-center"

// The month and year shown in the caption. In a select this is the visible stand-in: the native select sits on top
// of it, invisible, so the operating system draws the option list. pointer-events-none lets that select take the click.
const calendarCaptionLabelClassName =
  "pointer-events-none inline-flex items-center gap-2xs text-sm font-medium text-text-primary [&_svg]:text-icon-secondary"

const calendarDropdownsClassName =
  "flex items-center justify-center gap-xs [&>span]:text-sm [&>span]:font-medium [&>span]:text-text-primary"

// As tall as the caption row. min-w keeps two selects from sharing one touch target. The date library always writes
// data-disabled, as "false" when navigation is on, so the disabled styles match the value, not the attribute.
const calendarDropdownRootClassName = [
  "relative inline-flex h-element-md min-w-(--size-target-min) items-center justify-center rounded-element px-xs",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "hover:overlay-hover active:overlay-pressed",
  "has-focus-visible:focus-ring",
  "data-[disabled=true]:pointer-events-none data-[disabled=true]:[&_svg]:text-icon-disabled",
].join(" ")

// The select fills the row and, on touch, grows to size-target-min without changing the row's height.
const calendarDropdownClassName = [
  "absolute top-1/2 left-0 h-full w-full min-h-(--size-target-min) -translate-y-1/2 cursor-pointer opacity-0 outline-hidden",
].join(" ")

// As tall as the caption row, so the sm navigation buttons center on the month name (on touch too, where md grows).
const calendarNavClassName =
  "pointer-events-none absolute inset-x-md top-md flex h-element-md items-center justify-between"

// An icon button under 44px keeps its look and grows its target to size-target-min, like Button.
const calendarNavButtonClassName = [
  "pointer-events-auto relative inline-flex aspect-square h-element-sm items-center justify-center rounded-element",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring hover:overlay-hover active:overlay-pressed",
  "aria-disabled:pointer-events-none",
  // The svg carries its own color class, so the disabled color targets the svg too.
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary aria-disabled:[&_svg]:text-icon-disabled",
].join(" ")

const calendarGridClassName = "w-full border-collapse"

const calendarWeekdayClassName = "p-0 pb-xs text-center text-xs font-medium text-text-secondary"

// The grid cell of one day. The cell carries the selected fill (aria-selected is on the cell, not the button).
const calendarDayClassName = [
  "p-0 text-center align-middle",
  "rounded-element",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
].join(" ")

// The button inside the day cell: the md control height, square. Inside a selected cell the hover and pressed
// overlays are the accent solid's own, not the neutral ones. Today's border follows the text color so it remains
// visible on selected and range fills, with the keyboard focus ring outside it.
const calendarDayButtonBase = [
  "inline-flex aspect-square h-element-md items-center justify-center rounded-element border border-transparent font-medium text-sm",
  "[[data-today]_&]:border-current",
  "transition-control duration-fast ease-standard motion-safe:active:scale-pressed",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
]

const calendarDayButtonClassName = [
  ...calendarDayButtonBase,
  "[[data-selected]_&]:hover:overlay-hover-on-accent [[data-selected]_&]:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

// Range mode. Every day in a range has aria-selected and data-selected, so the fills come from the range modifier
// classes below, one fill per cell, and the cell has no corners of its own. The on-accent overlays read the
// data-range-end attribute CalendarDayButton sets on the two ends (and on a start that has no end yet); the muted
// middle keeps the neutral overlays.
const calendarRangeDayClassName = "p-0 text-center align-middle"

const calendarRangeDayButtonClassName = [
  ...calendarDayButtonBase,
  "data-range-end:hover:overlay-hover-on-accent data-range-end:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

// The ends: the accent solid, rounded on the outer side and square toward the band. A one-day range gets both.
const calendarRangeStartClassName = "rounded-s-element bg-accent text-text-on-accent"
const calendarRangeEndClassName = "rounded-e-element bg-accent text-text-on-accent"

// The days between the ends: one continuous band, square at both ends of each week row.
const calendarRangeMiddleClassName = "bg-accent-muted text-text-on-muted"

// The start before an end is picked looks like a single pick.
const calendarRangeAnchorClassName = "rounded-element bg-accent text-text-on-accent"

/** A function disables single days; true disables the whole calendar. */
type DateDisabled = boolean | ((date: Date) => boolean)

/** 0 is Sunday, 1 is Monday. */
type WeekStartsOn = 0 | 1

// The public captionLayout values. Hyphenated names stay object keys: a quoted value would be read as a class.
const CAPTION_LAYOUT = {
  label: true,
  dropdown: true,
  "dropdown-months": true,
  "dropdown-years": true,
} as const

/** label is the month and year as text. The other three put a select on the month, the year, or both. */
type CaptionLayout = keyof typeof CAPTION_LAYOUT

const YEAR_CAPTION = {
  dropdown: true,
  "dropdown-years": true,
} as const satisfies Partial<Record<CaptionLayout, true>>

// A year select needs a start and an end. Without them the date library stops at the end of this year, so the grid
// could not move into a later year. One hundred years each way covers a lifetime and a long booking horizon.
// minDate and maxDate replace either side.
const CAPTION_YEAR_SPAN = 100

function captionNavigation(minDate: Date | undefined, maxDate: Date | undefined, captionLayout: CaptionLayout) {
  const years = captionLayout in YEAR_CAPTION
  const today = new Date()
  return {
    startMonth: minDate ? startOfMonth(minDate) : years ? startOfYear(addYears(today, -CAPTION_YEAR_SPAN)) : undefined,
    endMonth: maxDate ? endOfMonth(maxDate) : years ? endOfYear(addYears(today, CAPTION_YEAR_SPAN)) : undefined,
  }
}

function clampMonth(target: Date, start: Date | undefined, end: Date | undefined, count: number) {
  let m = startOfMonth(target)
  if (end && (end.getFullYear() - m.getFullYear()) * 12 + end.getMonth() - m.getMonth() < count - 1)
    m = new Date(end.getFullYear(), end.getMonth() - count + 1, 1)
  return start && m < start ? start : m
}

/** One date, the default mode. */
type CalendarSingleValueProps = {
  mode?: "single"
  /** The picked date, when you control it. Explicit undefined means no selection. Pair it with onValueChange. */
  value?: Date
  /** The date picked on first render, when you don't control it. */
  defaultValue?: Date
  /** A second click on the picked day unpicks it, which sends undefined. */
  onValueChange?: (date: Date | undefined) => void
}

/** A start and an end date. */
type CalendarRangeValueProps = {
  mode: "range"
  /** The picked range, when you control it. Explicit undefined means no selection. Pair it with onValueChange. */
  value?: DateRange
  /** The range picked on first render, when you don't control it. */
  defaultValue?: DateRange
  /**
   * Called on every click: { from } after the first, { from, to } after the second, in date order. A click after a
   * complete range starts a new one; a click on the day of a one-day range sends undefined.
   */
  onValueChange?: (range: DateRange | undefined) => void
  rangeStartLabel?: string
  rangeEndLabel?: string
}

type CalendarSharedProps = {
  /** true disables every day; a function receives a date and returns whether that day is disabled. */
  disabled?: DateDisabled
  /** No day before this date can be picked or navigated to. */
  minDate?: Date
  /** No day after this date can be picked or navigated to. */
  maxDate?: Date
  /** A date-fns Locale object for month and weekday names. The default is enUS. */
  locale?: Locale
  /** The first day of the week: 0 Sunday or 1 Monday. Follows the locale when not set. */
  weekStartsOn?: WeekStartsOn
  /** How many months show at once, side by side from sm and stacked below it. Two suit ranges that cross a month. */
  numberOfMonths?: number
  /**
   * How the caption moves between months. dropdown is a month select and a year select. dropdown-months and
   * dropdown-years show one select and leave the other as text. label is the month and year as text.
   */
  captionLayout?: CaptionLayout
}

type CalendarProps = Omit<
  React.ComponentProps<typeof DayPicker>,
  | "mode"
  | "selected"
  | "defaultSelected"
  | "onSelect"
  | "required"
  | "disabled"
  | "startMonth"
  | "endMonth"
  | "locale"
  | "weekStartsOn"
  | "numberOfMonths"
  | "captionLayout"
  | "classNames"
  | "components"
  | "excludeDisabled"
  | "resetOnSelect"
  | "min"
  | "max"
> &
  CalendarSharedProps &
  (CalendarSingleValueProps | CalendarRangeValueProps)

const calendarClassNames = {
  months: calendarMonthsClassName,
  month: calendarMonthClassName,
  month_caption: calendarCaptionClassName,
  caption_label: calendarCaptionLabelClassName,
  dropdowns: calendarDropdownsClassName,
  dropdown_root: calendarDropdownRootClassName,
  dropdown: calendarDropdownClassName,
  // The date library adds this class next to dropdown. A real utility, so it does not fall back to an unstyled name.
  months_dropdown: "cursor-pointer",
  years_dropdown: "cursor-pointer",
  chevron: "pointer-events-none",
  nav: calendarNavClassName,
  button_previous: calendarNavButtonClassName,
  button_next: calendarNavButtonClassName,
  month_grid: calendarGridClassName,
  weekday: calendarWeekdayClassName,
  day: calendarDayClassName,
  day_button: calendarDayButtonClassName,
}

const calendarRangeClassNames = {
  ...calendarClassNames,
  day: calendarRangeDayClassName,
  day_button: calendarRangeDayButtonClassName,
  range_start: calendarRangeStartClassName,
  range_middle: calendarRangeMiddleClassName,
  range_end: calendarRangeEndClassName,
}

// A custom modifier for the start of a range that has no end yet.
const RANGE_ANCHOR = "rangeAnchor"

const CalendarRangeLabelsContext = React.createContext<{ start: string; end: string } | null>(null)

// The date library's own day button (it keeps the focus handling), plus two things a range needs: the data attribute
// that gives the ends their on-accent overlays, and the words that name the ends. The library names each day button
// with aria-label, which wins over any text inside the button, so the words join that label.
function CalendarDayButton({ day, modifiers, ...props }: DayButtonProps) {
  const {
    "aria-label": name,
    ...rest
  } = props
  const labels = React.useContext(CalendarRangeLabelsContext)
  const start = Boolean(labels && (modifiers.range_start || modifiers[RANGE_ANCHOR]))
  const end = Boolean(labels && modifiers.range_end)
  // A one-day range is both ends, so it gets both words.
  const words = [name, start ? labels?.start : undefined, end ? labels?.end : undefined].filter(Boolean)
  return (
    <DayButton
      day={day}
      modifiers={modifiers}
      {...rest}
      data-range-end={start || end ? "" : undefined}
      aria-label={words.join(", ") || undefined}
    />
  )
}

// Paging with the previous and next buttons: each month starts from the side it comes from (data-paging, see
// calendarMonthClassName), then transitions to its place.
function pageWith(direction: "next" | "previous", onClick: MonthButtonProps["onClick"], disabled: boolean) {
  return (event: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(event)
    // detail is 0 for a click made with Enter or Space: from the keyboard the month changes at once.
    if (event.detail === 0 || disabled) return
    const root = event.currentTarget.closest<HTMLElement>('[data-slot="calendar"]')
    // After the new month has rendered, before it paints.
    requestAnimationFrame(() => {
      const months = [...(root?.querySelectorAll("table") ?? [])].flatMap((grid) => grid.parentElement ?? [])
      for (const month of months) month.dataset.paging = direction
      // Apply the start position, then remove it so the month transitions from there.
      root?.getBoundingClientRect()
      for (const month of months) delete month.dataset.paging
    })
  }
}

type MonthButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>

function CalendarPreviousMonthButton({
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: MonthButtonProps) {
  return <PreviousMonthButton {...props} aria-disabled={ariaDisabled} onClick={pageWith("previous", onClick, ariaDisabled === true || ariaDisabled === "true")} />
}

function CalendarNextMonthButton({
  onClick,
  "aria-disabled": ariaDisabled,
  ...props
}: MonthButtonProps) {
  return <NextMonthButton {...props} aria-disabled={ariaDisabled} onClick={pageWith("next", onClick, ariaDisabled === true || ariaDisabled === "true")} />
}

const calendarComponents = {
  Chevron: CalendarChevron,
  DayButton: CalendarDayButton,
  PreviousMonthButton: CalendarPreviousMonthButton,
  NextMonthButton: CalendarNextMonthButton,
}

// The navigation caret, 16px regular. Left and right page by month. Down marks a month or year select.
const CHEVRON_BY_ORIENTATION: Record<string, typeof IconChevronLeft> = {
  left: IconChevronLeft,
  right: IconChevronRight,
  up: IconChevronUp,
  down: IconChevronDown,
}

function CalendarChevron({ orientation, className }: { orientation?: string; className?: string }) {
  const Icon = CHEVRON_BY_ORIENTATION[orientation ?? "left"] ?? IconChevronLeft
  return <Icon size={16} aria-hidden="true" className={className} />
}

// The props as one loose shape, read once at the top; the public union keeps callers type-safe.
type CalendarAnyProps = Omit<CalendarProps, "mode" | "value" | "defaultValue" | "onValueChange"> & {
  mode?: "single" | "range"
  value?: Date | DateRange
  defaultValue?: Date | DateRange
  onValueChange?: (value: never) => void
  rangeStartLabel?: string
  rangeEndLabel?: string
}

function Calendar(calendarProps: CalendarProps) {
  const {
    mode = "single",
    value,
    defaultValue,
    onValueChange,
    disabled,
    minDate,
    maxDate,
    locale,
    weekStartsOn,
    numberOfMonths = 1,
    captionLayout = "dropdown",
    rangeStartLabel = "start of range",
    rangeEndLabel = "end of range",
    className,
    modifiers,
    modifiersClassNames,
    dir,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    ...props
  } = calendarProps as CalendarAnyProps
  const [internal, setInternal] = React.useState<Date | DateRange | undefined>(defaultValue)
  const controlled = Object.prototype.hasOwnProperty.call(calendarProps, "value")
  const selected = controlled ? value : internal
  const report = onValueChange as ((next: Date | DateRange | undefined) => void) | undefined
  const labels = React.useMemo(() => ({ start: rangeStartLabel, end: rangeEndLabel }), [rangeStartLabel, rangeEndLabel])
  const { startMonth, endMonth } = captionNavigation(minDate, maxDate, captionLayout)
  const selectedStart = mode === "range" ? (selected as DateRange | undefined)?.from : (selected as Date | undefined)
  const [ownMonth, setOwnMonth] = React.useState(() => defaultMonth ?? selectedStart ?? new Date())
  const activeMonth = monthProp ?? clampMonth(ownMonth, startMonth, endMonth, numberOfMonths)

  const [rtl, setRtl] = React.useState(false)
  React.useEffect(() => {
    if (dir) return
    const el = document.documentElement
    const sync = () => setRtl((el.dir || getComputedStyle(el).direction) === "rtl")
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(el, { attributes: true, attributeFilter: ["dir"] })
    return () => observer.disconnect()
  }, [dir])

  // minDate and maxDate both fence navigation and disable the days outside them, on top of the caller's own matcher.
  const disabledMatchers = [
    minDate ? { before: minDate } : undefined,
    maxDate ? { after: maxDate } : undefined,
    disabled,
  ].filter((matcher) => matcher !== undefined)

  const shared = {
    "data-slot": "calendar",
    dir: dir ?? (rtl ? ("rtl" as const) : undefined),
    month: activeMonth,
    onMonthChange: (next: Date) => {
      if (!monthProp) setOwnMonth(next)
      onMonthChange?.(next)
    },
    disabled: disabledMatchers,
    locale,
    weekStartsOn,
    numberOfMonths,
    className: cn(calendarRootClassName, className),
    components: calendarComponents,
  }

  if (mode === "range") {
    const range = selected as DateRange | undefined
    const anchor = range?.from && !range.to ? range.from : undefined
    return (
      <CalendarRangeLabelsContext.Provider value={labels}>
        <DayPicker
          {...shared}
          mode="range"
          // The first click only ever sets the start, and a click after a complete range starts a new one.
          resetOnSelect
          // A range never spans a disabled day; such a second click starts a new range instead.
          excludeDisabled
          selected={range}
          onSelect={(next) => {
            if (!controlled) setInternal(next)
            report?.(next)
          }}
          classNames={calendarRangeClassNames}
          modifiers={{ ...modifiers, [RANGE_ANCHOR]: anchor ?? [] }}
          modifiersClassNames={{ ...modifiersClassNames, [RANGE_ANCHOR]: calendarRangeAnchorClassName }}
          {...props}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
        />
      </CalendarRangeLabelsContext.Provider>
    )
  }

  const date = selected as Date | undefined
  return (
    <DayPicker
      {...shared}
      mode="single"
      selected={date}
      onSelect={(next) => {
        if (!controlled) setInternal(next)
        report?.(next)
      }}
      classNames={calendarClassNames}
      modifiers={modifiers}
      modifiersClassNames={modifiersClassNames}
      {...props}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
    />
  )
}

export {
  Calendar,
  CalendarChevron,
  CalendarDayButton,
  calendarCaptionClassName,
  calendarCaptionLabelClassName,
  calendarDayButtonClassName,
  calendarDropdownClassName,
  calendarDropdownRootClassName,
  calendarDropdownsClassName,
  calendarDayClassName,
  calendarGridClassName,
  calendarMonthClassName,
  calendarMonthsClassName,
  calendarNavButtonClassName,
  calendarNavClassName,
  calendarRangeAnchorClassName,
  calendarRangeDayButtonClassName,
  calendarRangeDayClassName,
  calendarRangeEndClassName,
  calendarRangeMiddleClassName,
  calendarRangeStartClassName,
  calendarRootClassName,
  calendarWeekdayClassName,
  type CalendarProps,
  type CalendarRangeValueProps,
  type CalendarSharedProps,
  type CalendarSingleValueProps,
  type CaptionLayout,
  type DateDisabled,
  type DateRange,
  type WeekStartsOn,
}
