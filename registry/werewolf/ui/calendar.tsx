"use client"

import * as React from "react"
import { DayPicker } from "react-day-picker"
import { endOfMonth, startOfMonth, type Locale } from "date-fns"
import { CaretDownIcon, CaretLeftIcon, CaretRightIcon, CaretUpIcon } from "@phosphor-icons/react"

import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/calendar.spec.json. A thin month grid: a caption row with the previous and next
// month buttons over it, a row of weekday names, then the weeks of days. One day is picked (single mode in v1).
const calendarRootClassName = "relative w-fit p-md font-sans text-text-primary"

const calendarMonthsClassName = "flex flex-col gap-md"

const calendarMonthClassName = "flex flex-col gap-sm"

// The caption row; the navigation buttons are laid over it, from edge to edge of the padding.
const calendarCaptionClassName = "flex h-element-md items-center justify-center text-md font-medium text-text-primary"

const calendarNavClassName =
  "pointer-events-none absolute inset-x-md top-md flex items-center justify-between"

// An icon button under 44px keeps its look and grows its target to size-target-min, like Button.
const calendarNavButtonClassName = [
  "pointer-events-auto relative inline-flex aspect-square h-element-sm items-center justify-center rounded-element",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "transition-[color,background-color] duration-fast ease-standard",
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
// overlays are the accent solid's own, not the neutral ones. Today's underline is drawn here, because the cell's
// text-decoration does not reach an inline-flex child.
const calendarDayButtonClassName = [
  "inline-flex aspect-square h-element-md items-center justify-center rounded-element font-medium text-md",
  "[[data-today]_&]:underline",
  "transition-[color,background-color] duration-fast ease-standard",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "[[data-selected]_&]:hover:overlay-hover-on-accent [[data-selected]_&]:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

/** A function disables single days; true disables the whole calendar. */
type DateDisabled = boolean | ((date: Date) => boolean)

/** 0 is Sunday, 1 is Monday. */
type WeekStartsOn = 0 | 1

type CalendarValueProps = {
  /** The picked date, when you control it. Explicit undefined means no selection. Pair it with onValueChange. */
  value?: Date
  /** The date picked on first render, when you don't control it. */
  defaultValue?: Date
  /** Called with the picked date, or undefined when the user unpicks it. */
  onValueChange?: (date: Date | undefined) => void
  /** true disables every day; a function receives a date and returns whether that day is disabled. */
  disabled?: DateDisabled
  /** No day before this date can be picked or navigated to. */
  minDate?: Date
  /** No day after this date can be picked or navigated to. */
  maxDate?: Date
  /** A date-fns Locale for month and weekday names. The default is enUS. */
  locale?: Locale
  /** The first day of the week: 0 Sunday or 1 Monday. Follows the locale when not set. */
  weekStartsOn?: WeekStartsOn
}

type CalendarProps = Omit<
  React.ComponentProps<typeof DayPicker>,
  | "mode"
  | "selected"
  | "defaultSelected"
  | "onSelect"
  | "disabled"
  | "startMonth"
  | "endMonth"
  | "locale"
  | "weekStartsOn"
  | "classNames"
  | "components"
> &
  CalendarValueProps

const calendarClassNames = {
  months: calendarMonthsClassName,
  month: calendarMonthClassName,
  month_caption: calendarCaptionClassName,
  caption_label: calendarCaptionClassName,
  nav: calendarNavClassName,
  button_previous: calendarNavButtonClassName,
  button_next: calendarNavButtonClassName,
  month_grid: calendarGridClassName,
  weekday: calendarWeekdayClassName,
  day: calendarDayClassName,
  day_button: calendarDayButtonClassName,
}

// The navigation caret, 16px regular; the dropdowns are off, so it only ever points left or right.
const CHEVRON_BY_ORIENTATION: Record<string, typeof CaretLeftIcon> = {
  left: CaretLeftIcon,
  right: CaretRightIcon,
  up: CaretUpIcon,
  down: CaretDownIcon,
}

function CalendarChevron({ orientation, className }: { orientation?: string; className?: string }) {
  const Icon = CHEVRON_BY_ORIENTATION[orientation ?? "left"] ?? CaretLeftIcon
  return <Icon size={16} weight="regular" aria-hidden="true" className={className} />
}

function Calendar(calendarProps: CalendarProps) {
  const { value, defaultValue, onValueChange, disabled, minDate, maxDate, locale, weekStartsOn, className, ...props } = calendarProps
  const [internal, setInternal] = React.useState<Date | undefined>(defaultValue)
  const controlled = Object.prototype.hasOwnProperty.call(calendarProps, "value")
  const date = controlled ? value : internal

  // minDate and maxDate both fence navigation and disable the days outside them, on top of the caller's own matcher.
  const disabledMatchers = [
    minDate ? { before: minDate } : undefined,
    maxDate ? { after: maxDate } : undefined,
    disabled,
  ].filter((matcher) => matcher !== undefined)

  return (
    <DayPicker
      data-slot="calendar"
      mode="single"
      selected={date}
      defaultMonth={date}
      onSelect={(selected) => {
        if (!controlled) setInternal(selected)
        onValueChange?.(selected)
      }}
      disabled={disabledMatchers}
      startMonth={minDate ? startOfMonth(minDate) : undefined}
      endMonth={maxDate ? endOfMonth(maxDate) : undefined}
      locale={locale}
      weekStartsOn={weekStartsOn}
      className={cn(calendarRootClassName, className)}
      classNames={calendarClassNames}
      components={{ Chevron: CalendarChevron }}
      {...props}
    />
  )
}

export {
  Calendar,
  CalendarChevron,
  calendarCaptionClassName,
  calendarDayButtonClassName,
  calendarDayClassName,
  calendarGridClassName,
  calendarMonthClassName,
  calendarMonthsClassName,
  calendarNavButtonClassName,
  calendarNavClassName,
  calendarRootClassName,
  calendarWeekdayClassName,
  type CalendarProps,
  type DateDisabled,
  type WeekStartsOn,
}
