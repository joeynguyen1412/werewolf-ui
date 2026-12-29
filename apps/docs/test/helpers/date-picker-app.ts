// What the app around Calendar and DatePicker passes in their scenarios. The unit suites and browser scenes share it.
import { fr } from "date-fns/locale"
import type { ScenarioApp } from "./scenario-app"

type Props = Record<string, unknown>
export type JsonRange = { from?: string | null; to?: string | null }
export type DateRangeValue = { from: Date | undefined; to?: Date | undefined }

const dateCache = new Map<string, Date>()

export function parseIsoDate(iso: string): Date {
  let cached = dateCache.get(iso)
  if (!cached) {
    const [year, month, day] = iso.split("-").map(Number)
    cached = new Date(year!, month! - 1, day!)
    dateCache.set(iso, cached)
  }
  return cached
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

const rangeCache = new WeakMap<object, DateRangeValue>()

export function toCalendarValue(raw: unknown): Date | DateRangeValue | undefined {
  if (raw === null || raw === undefined) return undefined
  if (raw instanceof Date) return raw
  if (typeof raw === "string") return parseIsoDate(raw)
  if (typeof raw === "object") {
    let cached = rangeCache.get(raw)
    if (!cached) {
      const { from, to } = raw as JsonRange
      cached = {
        from: typeof from === "string" ? parseIsoDate(from) : undefined,
        ...(typeof to === "string" ? { to: parseIsoDate(to) } : {}),
      }
      rangeCache.set(raw, cached)
    }
    return cached
  }
  return undefined
}

export function fromCalendarValue(value: unknown): string | JsonRange | null {
  if (value === null || value === undefined) return null
  if (value instanceof Date) return formatIsoDate(value)
  if (typeof value === "object") {
    const { from, to } = value as { from?: Date; to?: Date }
    if (!from) return null
    return to ? { from: formatIsoDate(from), to: formatIsoDate(to) } : { from: formatIsoDate(from) }
  }
  return null
}

const disabledCache = new Map<string, (date: Date) => boolean>()

function disabledFor(raw: unknown): boolean | ((date: Date) => boolean) | undefined {
  if (typeof raw === "boolean") return raw
  if (typeof raw === "string") {
    let fn = disabledCache.get(raw)
    if (!fn) {
      const target = raw
      fn = (date: Date) => formatIsoDate(date) === target
      disabledCache.set(raw, fn)
    }
    return fn
  }
  return undefined
}

export function calendarProps(held: Props, initial: Props) {
  const passed: Props = {}
  if ("mode" in held) passed.mode = held.mode
  if ("value" in initial) passed.value = toCalendarValue(held.value)
  if ("defaultValue" in held) passed.defaultValue = toCalendarValue(held.defaultValue)
  if ("disableDay" in held && held.disableDay) passed.disabled = disabledFor(held.disableDay)
  else if ("disabled" in held) passed.disabled = held.disabled
  if ("minDate" in held) passed.minDate = typeof held.minDate === "string" ? parseIsoDate(held.minDate) : undefined
  if ("maxDate" in held) passed.maxDate = typeof held.maxDate === "string" ? parseIsoDate(held.maxDate) : undefined
  if (held.locale === "fr") passed.locale = fr
  if ("weekStartsOn" in held) passed.weekStartsOn = held.weekStartsOn
  if ("numberOfMonths" in held) passed.numberOfMonths = held.numberOfMonths
  if ("captionLayout" in held) passed.captionLayout = held.captionLayout
  if ("rangeStartLabel" in held) passed.rangeStartLabel = held.rangeStartLabel
  if ("rangeEndLabel" in held) passed.rangeEndLabel = held.rangeEndLabel
  return passed
}

export function datePickerProps(held: Props, initial: Props) {
  const passed = calendarProps(held, initial)
  for (const key of ["placeholder", "modal", "size"]) {
    if (key in held) passed[key] = held[key]
  }
  if ("invalid" in held) passed["aria-invalid"] = held.invalid ? "true" : undefined
  return passed
}

export function handleDateChange(held: Props, app: ScenarioApp, value: unknown) {
  app.change("value", fromCalendarValue(value))
  if (held.focusOnChange) document.getElementById("next")?.focus()
}
