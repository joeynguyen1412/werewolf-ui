import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"
import { format, isSameDay, type Locale } from "date-fns"

import { cn } from "@/registry/werewolf/lib/utils"
import { fieldDisabledClassName, fieldFocusClassName, fieldHoverClassName, fieldSurfaceClassName } from "@/registry/werewolf/lib/field-surface"
import type { CalendarProps, DateRange } from "@/registry/werewolf/svelte/ui/calendar"

export { default as DatePicker } from "./DatePicker.svelte"

// Token bindings mirror components/date-picker.spec.json. A field-looking trigger that opens a Calendar in a Popover.
// The trigger has the same field look as Input md: raised fill, light edge, input font size.
export const datePickerTriggerBase = [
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

export const datePickerTriggerClassNames = {
  sm: cn(datePickerTriggerBase, "h-element-sm px-md"),
  md: cn(datePickerTriggerBase, "h-element-md px-md"),
  lg: cn(datePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(datePickerTriggerBase, "h-element-xl px-lg"),
}

export type DatePickerSize = keyof typeof datePickerTriggerClassNames

// The trigger text: PPP for one date; PP for each end of a range, joined by an en dash. A one-day range shows one date.
export function formatValue(value: Date | DateRange, locale: Locale | undefined): string {
  if (value instanceof Date) return format(value, "PPP", { locale })
  const { from, to } = value
  if (!from) return ""
  if (!to || isSameDay(from, to)) return format(from, "PP", { locale })
  return `${format(from, "PP", { locale })} \u2013 ${format(to, "PP", { locale })}`
}

export function isEmpty(value: Date | DateRange | undefined): boolean {
  return value === undefined || (!(value instanceof Date) && !value.from)
}

export type DatePickerProps = Pick<
  CalendarProps,
  "mode" | "value" | "defaultValue" | "onValueChange" | "disabled" | "minDate" | "maxDate" | "locale" | "weekStartsOn" | "numberOfMonths" | "captionLayout" | "rangeStartLabel" | "rangeEndLabel"
> & {
  /** Text shown while nothing is picked. */
  placeholder?: string
  /** Whether the popover blocks interaction outside it. */
  modal?: boolean
  size?: DatePickerSize
  /** The trigger. Attributes (id for a <label for>, aria-label, aria-describedby) go on it. */
  class?: ClassValue
} & Omit<HTMLButtonAttributes, "class" | "children" | "type" | "disabled" | "value">
