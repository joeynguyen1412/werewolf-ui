import type { ClassValue, HTMLButtonAttributes } from "svelte/elements"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"

export { default as TimePicker } from "./TimePicker.svelte"

// Token bindings mirror components/time-picker.spec.json. The trigger matches DatePicker: a field that opens a popover.
export const timePickerTriggerBase = [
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
  "aria-invalid:border-border-danger",
].join(" ")

export const timePickerTriggerClassNames = {
  sm: cn(timePickerTriggerBase, "h-element-sm px-md"),
  md: cn(timePickerTriggerBase, "h-element-md px-md"),
  lg: cn(timePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(timePickerTriggerBase, "h-element-xl px-lg"),
}

export type TimePickerSize = keyof typeof timePickerTriggerClassNames

export const timePickerOptionClassName = [
  "flex h-element-sm w-full shrink-0 items-center justify-center rounded-item px-sm",
  "font-sans text-sm text-text-primary tabular-nums",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
  "transition-control duration-fast ease-standard",
].join(" ")

export const MINUTE_STEPS = [1, 5, 15, 30] as const

export type TimePickerMinuteStep = (typeof MINUTE_STEPS)[number]

export type TimePickerParts = { hour: number; minute: number }

const TIME_VALUE = /^([01]\d|2[0-3]):([0-5]\d)$/

export function parseTime(value: string | undefined): TimePickerParts | undefined {
  if (!value) return undefined
  const match = TIME_VALUE.exec(value)
  if (!match) return undefined
  return { hour: Number(match[1]), minute: Number(match[2]) }
}

export function formatTime(hour: number, minute: number) {
  return padTime(hour) + String.fromCharCode(58) + padTime(minute)
}

export function padTime(value: number) {
  return String(value).padStart(2, "0")
}

export function minuteSteps(step: number) {
  const values: number[] = []
  for (let value = 0; value < 60; value += step) values.push(value)
  return values
}

export type TimePickerProps = {
  /** The time as "HH:mm": bind it with bind:value, or pass it with onValueChange. */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  minuteStep?: TimePickerMinuteStep
  placeholder?: string
  disabled?: boolean
  modal?: boolean
  size?: TimePickerSize
  hourLabel?: string
  minuteLabel?: string
  name?: string
  class?: ClassValue
} & Omit<HTMLButtonAttributes, "value" | "disabled" | "children" | "type" | "class" | "name">
