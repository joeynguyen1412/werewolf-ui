"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { IconClock } from "@tabler/icons-react"

import { cn } from "@/registry/werewolf/lib/utils"
import {
  fieldSurfaceClassName,
  fieldHoverClassName,
  fieldFocusClassName,
  fieldDisabledClassName,
} from "@/registry/werewolf/lib/field-surface"
import { moveIndex } from "@/registry/werewolf/lib/behaviors"
import { composeRefs, useAgentControl } from "@/registry/werewolf/lib/agent-control"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/werewolf/ui/popover"

// Token bindings mirror components/time-picker.spec.json. The trigger matches DatePicker: a field that opens a popover.
const timePickerTriggerBase = [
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

const timePickerTriggerClassNames = {
  sm: cn(timePickerTriggerBase, "h-element-sm px-md"),
  md: cn(timePickerTriggerBase, "h-element-md px-md"),
  lg: cn(timePickerTriggerBase, "h-element-lg px-md"),
  xl: cn(timePickerTriggerBase, "h-element-xl px-lg"),
}

type TimePickerSize = keyof typeof timePickerTriggerClassNames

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
  size?: TimePickerSize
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
  const [active, setActive] = React.useState<number | undefined>(undefined)
  const tabStop =
    active !== undefined && values.includes(active)
      ? active
      : selected !== undefined && values.includes(selected)
        ? selected
        : values[0]
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
      const targetSlot = (event.key === "ArrowRight") !== rtl ? "minute" : "hour"
      if (targetSlot !== slot) {
        const panel = event.currentTarget.parentElement?.parentElement
        const target =
          panel?.querySelector<HTMLButtonElement>(`[data-slot="${targetSlot}"] [role="option"][tabindex="0"]`) ??
          panel?.querySelector<HTMLButtonElement>(`[data-slot="${targetSlot}"] [role="option"]`)
        if (target) {
          event.preventDefault()
          target.focus()
        }
      }
      return
    }
    const items = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
        '[role="option"]',
      ),
    ]
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    const vertical = event.key === "ArrowDown" || event.key === "ArrowUp"
    const next = index < 0 && vertical ? 0 : moveIndex(index, items.length, event.key)
    if (next === null) return
    event.preventDefault()
    setActive(values[next])
    items[next]?.focus()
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
              tabIndex={value === tabStop ? 0 : -1}
              autoFocus={slot === "hour" && value === tabStop}
              ref={isSelected ? (node) => node?.scrollIntoView?.({ block: "nearest" }) : undefined}
              className={optionClassName}
              onFocus={() => setActive(value)}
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
    size = "md",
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

  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const setTriggerRef = React.useMemo(() => composeRefs(triggerRef, props.ref), [props.ref])
  useAgentControl({
    kind: "timepicker",
    element: () => triggerRef.current,
    state: () => ({ value: current ? formatTime(current.hour, current.minute) : null, minuteStep: step }),
    actions: {
      // The same value a person's hour and minute picks commit, so the time has to fall on the minute step.
      setValue: ({ value: next }) => {
        const parts = typeof next === "string" ? parseTime(next.trim()) : undefined
        if (!parts) throw new Error(`${String(next)} is not a time of day in hours and minutes.`)
        if (parts.minute % step !== 0) throw new Error(`Minutes go in steps of ${step}.`)
        flushSync(() => commit(formatTime(parts.hour, parts.minute)))
      },
    },
  })

  return (
    <>
      <Popover open={open} onOpenChange={onOpenChange} modal={modal}>
        <PopoverTrigger asChild>
          <button
            type="button"
            data-slot="time-picker-trigger"
            data-placeholder={current ? undefined : ""}
            disabled={disabled}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={describedBy}
            className={cn(timePickerTriggerClassNames[size], className)}
            {...props}
            ref={setTriggerRef}
          >
            <IconClock
              size={size === "xl" ? 20 : 16}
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

export { TimePicker, timePickerTriggerClassNames, type TimePickerSize, type TimePickerProps }
