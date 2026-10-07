"use client"

import * as React from "react"
import { DayPicker } from "react-day-picker"
import { endOfMonth, format, startOfMonth, type Locale } from "date-fns"
import {
  CalendarIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpIcon,
} from "@phosphor-icons/react"

import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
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
  "aria-disabled:pointer-events-none aria-disabled:text-icon-disabled",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
].join(" ")

const calendarGridClassName = "w-full border-collapse"

const calendarWeekdayClassName = "p-0 pb-xs text-center text-xs font-medium text-text-secondary"

// The grid cell of one day. The cell carries the selected fill (aria-selected is on the cell, not the button).
const calendarDayClassName = [
  "p-0 text-center align-middle",
  "rounded-element",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
  "data-today:underline",
].join(" ")

// The button inside the day cell: the md control height, square. Inside a selected cell the hover and pressed
// overlays are the accent solid's own, not the neutral ones.
const calendarDayButtonClassName = [
  "inline-flex aspect-square h-element-md items-center justify-center rounded-element font-medium text-md",
  "transition-[color,background-color] duration-fast ease-standard",
  "outline-hidden focus-visible:focus-ring",
  "hover:overlay-hover active:overlay-pressed",
  "[[data-selected]_&]:hover:overlay-hover-on-accent [[data-selected]_&]:active:overlay-pressed-on-accent",
  "disabled:pointer-events-none disabled:text-text-disabled",
].join(" ")

// The DatePicker trigger, the same field look as Input md: sunken fill, control border, input font size.
const datePickerTriggerClassName = [
  "inline-flex w-full min-w-0 items-center justify-start gap-sm",
  "h-element-md rounded-element border border-border-control bg-background-sunken px-md",
  "font-sans text-input text-text-primary",
  "transition-[color,background-color,border-color] duration-fast ease-standard",
  "outline-hidden focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

/** A function disables single days; true disables the whole calendar. */
type DateDisabled = boolean | ((date: Date) => boolean)

type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6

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
  /** The first day of the week. Follows the locale when not set. */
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

type DatePickerProps = CalendarValueProps & {
  /** Text shown while no date is picked. */
  placeholder?: string
  /** Whether the popover blocks interaction outside it. */
  modal?: boolean
} & Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "disabled" | "children" | "type">

function DatePicker(datePickerProps: DatePickerProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    disabled,
    minDate,
    maxDate,
    locale,
    weekStartsOn,
    placeholder = "Pick a date",
    modal,
    className,
    "aria-label": ariaLabel,
    ...props
  } = datePickerProps
  const [internal, setInternal] = React.useState<Date | undefined>(defaultValue)
  const [open, setOpen] = React.useState(false)
  const controlled = Object.prototype.hasOwnProperty.call(datePickerProps, "value")
  const date = controlled ? value : internal

  return (
    <Popover open={open} onOpenChange={setOpen} modal={modal}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="date-picker-trigger"
          disabled={disabled === true}
          aria-label={ariaLabel}
          className={cn(datePickerTriggerClassName, className)}
          {...props}
        >
          <CalendarIcon size={16} weight="regular" aria-hidden="true" data-slot="date-picker-icon" />
          <span className={date || disabled === true ? undefined : "text-text-secondary"}>
            {date ? format(date, "PPP", { locale }) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={ariaLabel ?? placeholder} className="w-auto p-0">
        <Calendar
          autoFocus
          value={date}
          onValueChange={(picked) => {
            if (!controlled) setInternal(picked)
            onValueChange?.(picked)
            // A picked date is the answer; close so the popover never needs a Done button.
            if (picked) setOpen(false)
          }}
          disabled={disabled}
          minDate={minDate}
          maxDate={maxDate}
          locale={locale}
          weekStartsOn={weekStartsOn}
        />
      </PopoverContent>
    </Popover>
  )
}

export {
  Calendar,
  CalendarChevron,
  DatePicker,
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
  datePickerTriggerClassName,
  type CalendarProps,
  type DatePickerProps,
  type DateDisabled,
  type WeekStartsOn,
}
