"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarBlankIcon } from "@phosphor-icons/react"

import { Calendar, type CalendarProps } from "@/registry/werewolf/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/werewolf/ui/popover"
import { cn } from "@/registry/werewolf/lib/utils"

// Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
// The trigger has the same field look as Input md: sunken fill, control border, input font size.
const datePickerTriggerClassName = [
  "inline-flex w-full min-w-0 items-center justify-start gap-sm",
  "h-element-md rounded-element border border-border-control bg-background-sunken px-md",
  "font-sans text-input text-text-primary",
  "transition-[color,background-color,border-color] duration-fast ease-standard",
  "outline-hidden focus-visible:focus-ring",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  "disabled:pointer-events-none disabled:border-transparent disabled:bg-background-disabled disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
].join(" ")

type DatePickerProps = Pick<
  CalendarProps,
  "value" | "defaultValue" | "onValueChange" | "disabled" | "minDate" | "maxDate" | "locale" | "weekStartsOn"
> & {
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
    "aria-describedby": ariaDescribedBy,
    "aria-labelledby": ariaLabelledBy,
    ...props
  } = datePickerProps
  const [internal, setInternal] = React.useState<Date | undefined>(defaultValue)
  const [open, setOpen] = React.useState(false)
  const controlled = Object.prototype.hasOwnProperty.call(datePickerProps, "value")
  const date = controlled ? value : internal
  const valueId = React.useId()
  // A label (htmlFor, aria-label or aria-labelledby) replaces the button's text as its name, so the picked date joins
  // the description, ahead of the caller's hint. Without one the text is the name already.
  const labeled = props.id !== undefined || ariaLabel !== undefined || ariaLabelledBy !== undefined
  const describedBy = [labeled ? valueId : undefined, ariaDescribedBy].filter(Boolean).join(" ") || undefined

  return (
    <Popover open={open} onOpenChange={setOpen} modal={modal}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="date-picker-trigger"
          disabled={disabled === true}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-describedby={describedBy}
          className={cn(datePickerTriggerClassName, className)}
          {...props}
        >
          <CalendarBlankIcon size={16} weight="regular" aria-hidden="true" data-slot="date-picker-icon" />
          <span id={valueId} className={date || disabled === true ? undefined : "text-text-secondary"}>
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

export { DatePicker, datePickerTriggerClassName, type DatePickerProps }
