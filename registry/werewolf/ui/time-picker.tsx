"use client"

import * as React from "react"
import { IconClock } from "@/registry/werewolf/lib/icons"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/werewolf/ui/popover"

// Token bindings mirror components/time-picker.spec.json. The trigger matches DatePicker: a field that opens a popover.
const timePickerTriggerClassName = [
  "inline-flex w-96 max-w-full min-w-0 items-center justify-start gap-sm",
  "h-element-md rounded-element border border-border-strong bg-background-raised shadow-low px-md",
  "font-sans text-input text-text-primary",
  "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
  "outline-hidden hover:border-border-control focus-visible:border-focus-ring focus-visible:ring-4 focus-visible:ring-border",
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:text-icon-secondary",
  "disabled:pointer-events-none disabled:border-dashed disabled:border-border-strong disabled:bg-transparent disabled:shadow-none disabled:text-text-disabled disabled:[&_svg]:text-icon-disabled",
  "aria-invalid:border-border-danger",
].join(" ")

const optionClassName = [
  "flex h-element-sm w-full shrink-0 items-center justify-center rounded-item px-sm",
  "font-sans text-sm text-text-primary tabular-nums",
  "outline-hidden hover:overlay-hover focus-visible:focus-ring",
  "aria-selected:bg-accent aria-selected:text-text-on-accent",
  "transition-control duration-fast ease-standard",
].join(" ")

const MINUTE_STEPS = [1, 5, 15, 30] as const

type MinuteStep = (typeof MINUTE_STEPS)[number]

type TimeParts = { hour: number; minute: number }

type TimePickerProps = Omit<
  React.ComponentProps<"button">,
  "value" | "defaultValue" | "disabled" | "children" | "type"
> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  minuteStep?: MinuteStep
  placeholder?: string
  disabled?: boolean
  modal?: boolean
  hourLabel?: string
  minuteLabel?: string
  name?: string
}

const TIME_VALUE = /^([01]\d|2[0-3]):([0-5]\d)$/

function parseTime(value: string | undefined): TimeParts | undefined {
  if (!value) return undefined
  const match = TIME_VALUE.exec(value)
  if (!match) return undefined
  return { hour: Number(match[1]), minute: Number(match[2]) }
}

function formatTime(hour: number, minute: number) {
  return pad(hour) + String.fromCharCode(58) + pad(minute)
}

function pad(value: number) {
  return String(value).padStart(2, "0")
}

function steps(step: number) {
  const values: number[] = []
  for (let value = 0; value < 60; value += step) values.push(value)
  return values
}

function TimeColumn({
  label,
  values,
  selected,
  slot,
  onSelect,
}: {
  label: string
  values: number[]
  selected: number | undefined
  slot: "hour" | "minute"
  onSelect: (value: number) => void
}) {
  const headingId = React.useId()
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="option"]',
      ),
    ]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const move = (next: number) => {
      event.preventDefault()
      items[next]?.focus()
    }
    if (event.key === "ArrowDown")
      move(Math.min(items.length - 1, index < 0 ? 0 : index + 1))
    else if (event.key === "ArrowUp")
      move(Math.max(0, index < 0 ? 0 : index - 1))
    else if (event.key === "Home") move(0)
    else if (event.key === "End") move(items.length - 1)
  }
  return (
    <div className="flex w-16 flex-col gap-2xs">
      <span
        id={headingId}
        className="px-sm text-xs font-medium text-text-secondary"
      >
        {label}
      </span>
      <div
        role="listbox"
        aria-labelledby={headingId}
        data-slot={slot}
        className="flex max-h-48 flex-col overflow-y-auto"
        onKeyDown={onKeyDown}
      >
        {values.map((value) => {
          const isSelected = value === selected
          return (
            <button
              key={value}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              autoFocus={
                slot === "hour" &&
                (isSelected || (selected === undefined && value === 0))
              }
              ref={isSelected ? (node) => node?.scrollIntoView?.({ block: "nearest" }) : undefined}
              className={optionClassName}
              onClick={() => onSelect(value)}
            >
              {pad(value)}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function TimePicker(timePickerProps: TimePickerProps) {
  const {
    value,
    defaultValue,
    onValueChange,
    minuteStep = 5,
    placeholder = "Pick a time",
    disabled = false,
    modal,
    hourLabel = "Hours",
    minuteLabel = "Minutes",
    name,
    className,
    "aria-label": ariaLabel,
    "aria-describedby": ariaDescribedBy,
    "aria-labelledby": ariaLabelledBy,
    ...props
  } = timePickerProps
  const controlled = Object.prototype.hasOwnProperty.call(
    timePickerProps,
    "value",
  )
  const [internal, setInternal] = React.useState(defaultValue)
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<Partial<TimeParts>>({})
  const current = parseTime(controlled ? value : internal)
  const valueId = React.useId()
  const labeled =
    props.id !== undefined ||
    ariaLabel !== undefined ||
    ariaLabelledBy !== undefined
  const describedBy =
    [labeled ? valueId : undefined, ariaDescribedBy].filter(Boolean).join(" ") || undefined
  const hours = React.useMemo(
    () => Array.from({ length: 24 }, (_, hour) => hour),
    [],
  )
  const step = Number(minuteStep) as MinuteStep
  const minutes = React.useMemo(() => steps(step), [step])

  const commit = (next: string) => {
    if (!controlled) setInternal(next)
    onValueChange?.(next)
  }

  const onOpenChange = (next: boolean) => {
    if (next) setDraft(current ?? {})
    setOpen(next)
  }

  const pick = (part: "hour" | "minute", picked: number) => {
    const next = { ...draft, [part]: picked }
    setDraft(next)
    if (next.hour === undefined || next.minute === undefined) return
    commit(formatTime(next.hour, next.minute))
    if (part === "minute") setOpen(false)
  }

  if (!MINUTE_STEPS.includes(step)) throw new RangeError("TimePicker minuteStep must be 1, 5, 15 or 30")

  return (
    <>
      <Popover open={open} onOpenChange={onOpenChange} modal={modal}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-slot="time-picker-trigger"
            disabled={disabled}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={describedBy}
            className={cn(timePickerTriggerClassName, className)}
            {...props}
          >
            <IconClock
              size={16}
              aria-hidden="true"
              data-slot="time-picker-icon"
            />
            <span
              id={valueId}
              className={!current && disabled !== true ? "truncate text-text-secondary" : "truncate"}
            >
              {current ? formatTime(current.hour, current.minute) : placeholder}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={ariaLabel ?? placeholder}
          className="w-auto"
        >
          <div className="flex gap-sm">
            <TimeColumn
              label={hourLabel}
              values={hours}
              selected={draft.hour}
              slot="hour"
              onSelect={(hour) => pick("hour", hour)}
            />
            <TimeColumn
              label={minuteLabel}
              values={minutes}
              selected={draft.minute}
              slot="minute"
              onSelect={(minute) => pick("minute", minute)}
            />
          </div>
        </PopoverContent>
      </Popover>
      {name ? (
        <input
          type="hidden"
          name={name}
          value={current ? formatTime(current.hour, current.minute) : ""}
          disabled={disabled || undefined}
        />
      ) : null}
    </>
  )
}

export { TimePicker, timePickerTriggerClassName, type TimePickerProps }
