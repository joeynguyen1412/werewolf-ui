"use client"

import * as React from "react"
import { format, isSameDay, type Locale } from "date-fns"
import { IconCalendar } from "@tabler/icons-react"

import {
  Calendar,
  type CalendarRangeValueProps,
  type CalendarSharedProps,
  type CalendarSingleValueProps,
  type DateRange,
} from "@/registry/werewolf/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"
import { composeRefs, useAgentDatePicker } from "@/registry/werewolf/lib/agent-control"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

// Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
// The trigger has the same field look as Input md: raised fill, light edge, input font size.
const datePickerTriggerBase = [
  "relative inline-flex w-96 max-w-full min-w-0 items-center justify-start gap-sm",
  "before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-(--size-target-min) before:min-w-(--size-target-min) before:-translate-1/2",
  "rounded-element",
  fieldSurfaceClassName,
  "font-sans text-input text-text-primary",
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  "outline-hidden",
  fieldHoverClassName,
  fieldFocusClassName,
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  fieldDisabledClassName,
  "disabled:[&_svg]:text-icon-disabled",
  "data-placeholder:text-text-secondary",
  // Invalid draws the danger border, like Input, and keeps it while focused.
  "aria-invalid:border-border-danger",
].join(" ")

const datePickerTriggerClassNames = {
  sm: cn(datePickerTriggerBase, "h-element-sm px-md"),
  md: cn(datePickerTriggerBase, "h-element-md px-md"),
  lg: cn(datePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(datePickerTriggerBase, "h-element-xl px-lg"),
}

type DatePickerSize = keyof typeof datePickerTriggerClassNames

type DatePickerProps = CalendarSharedProps & {
  /** Text shown while nothing is picked. */
  placeholder?: string
  /** Whether the popover blocks interaction outside it. */
  modal?: boolean
  size?: DatePickerSize
} & (CalendarSingleValueProps | CalendarRangeValueProps) &
  Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "disabled" | "children" | "type">

// The props as one loose shape, read once at the top; the public union keeps callers type-safe.
type DatePickerAnyProps = Omit<DatePickerProps, "mode" | "value" | "defaultValue" | "onValueChange"> & {
  mode?: "single" | "range"
  value?: Date | DateRange
  defaultValue?: Date | DateRange
  onValueChange?: (value: never) => void
  rangeStartLabel?: string
  rangeEndLabel?: string
}

// The trigger text: PPP for one date; PP for each end of a range, joined by an en dash. A one-day range shows one date.
function formatValue(value: Date | DateRange, locale: Locale | undefined): string {
  if (value instanceof Date) return format(value, "PPP", { locale })
  const { from, to } = value
  if (!from) return ""
  if (!to || isSameDay(from, to)) return format(from, "PP", { locale })
  return `${format(from, "PP", { locale })} \u2013 ${format(to, "PP", { locale })}`
}

function isEmpty(value: Date | DateRange | undefined): boolean {
  return value === undefined || (!(value instanceof Date) && !value.from)
}

function DatePicker(datePickerProps: DatePickerProps) {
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
    numberOfMonths,
    captionLayout,
    rangeStartLabel,
    rangeEndLabel,
    placeholder = "Pick a date",
    modal,
    size = "md",
    className,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    "aria-labelledby": ariaLabelledBy,
    ref,
    ...props
  } = datePickerProps as DatePickerAnyProps & { ref?: React.Ref<HTMLButtonElement> }
  const [internal, setInternal] = React.useState<Date | DateRange | undefined>(defaultValue)
  const [open, setOpen] = React.useState(false)
  // Range mode only: the range being picked while the popover is open. The app hears about it once it is complete.
  const [draft, setDraft] = React.useState<DateRange | undefined>(undefined)
  const controlled = Object.prototype.hasOwnProperty.call(datePickerProps, "value")
  const current = controlled ? value : internal
  const report = onValueChange as ((next: Date | DateRange | undefined) => void) | undefined
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const setRefs = React.useMemo(() => composeRefs(triggerRef, ref), [ref])
  const valueId = React.useId()
  // A label (htmlFor, aria-label or aria-labelledby) replaces the button's text as its name, so the picked date joins
  // the description, ahead of the caller's hint. Without one the text is the name already.
  const labeled = props.id !== undefined || ariaLabel !== undefined || ariaLabelledBy !== undefined
  const describedBy = [labeled ? valueId : undefined, ariaDescribedBy].filter(Boolean).join(" ") || undefined
  const empty = isEmpty(current)

  const commit = (next: Date | DateRange | undefined) => {
    if (!controlled) setInternal(next)
    report?.(next)
  }

  useAgentDatePicker({
    triggerRef,
    mode,
    value: current,
    placeholder,
    minDate,
    maxDate,
    disabled,
    onCommit: (next) => {
      commit(next)
      setDraft(next instanceof Date ? undefined : next)
      if (open) setOpen(false)
    },
  })

  // Opening starts the draft from the value; closing (Escape, an outside click) drops it, so a start without an end
  // never reaches the app.
  const onOpenChange = (next: boolean) => {
    if (next) setDraft(current as DateRange | undefined)
    setOpen(next)
  }

  const calendarShared = {
    autoFocus: true,
    disabled,
    minDate,
    maxDate,
    locale,
    weekStartsOn,
    numberOfMonths,
    captionLayout,
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange} modal={modal}>
      <PopoverTrigger asChild>
        <button
          ref={setRefs}
          type="button"
          data-slot="date-picker-trigger"
          data-placeholder={empty ? "" : undefined}
          disabled={disabled === true}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          className={cn(datePickerTriggerClassNames[size], className)}
          {...props}
        >
          <IconCalendar size={size === "xl" ? 20 : 16} aria-hidden="true" data-slot="date-picker-icon" />
          <span id={valueId} className={empty && disabled !== true ? "truncate text-text-secondary" : "truncate"}>
            {current && !empty ? formatValue(current, locale) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={ariaLabel ?? placeholder} className="w-auto p-0">
        {mode === "range" ? (
          <Calendar
            {...calendarShared}
            mode="range"
            value={draft}
            rangeStartLabel={rangeStartLabel}
            rangeEndLabel={rangeEndLabel}
            onValueChange={(next) => {
              setDraft(next)
              if (next === undefined) {
                // Clicking the day of a one-day range clears it.
                commit(undefined)
              } else if (next.from && next.to) {
                // A complete range is the answer; close so the popover never needs a Done button.
                commit(next)
                setOpen(false)
              }
            }}
          />
        ) : (
          <Calendar
            {...calendarShared}
            value={current as Date | undefined}
            onValueChange={(picked) => {
              commit(picked)
              // A picked date is the answer; close so the popover never needs a Done button.
              if (picked) setOpen(false)
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker, datePickerTriggerClassNames, type DatePickerSize, type DatePickerProps }
