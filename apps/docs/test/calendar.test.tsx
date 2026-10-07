// @vitest-environment jsdom
// Markup and token bindings, then picking days in jsdom. Checklist: WAI-ARIA APG grid pattern (one tab stop,
// arrow keys move focus, aria-selected on the picked cell), and the popover dialog for DatePicker.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest"

import spec from "../../../components/calendar.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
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
  type WeekStartsOn,
} from "@/registry/werewolf/ui/calendar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const calendarSpec = spec as ComponentSpec

// A fixed month so every assertion can name its days. November 2026 starts on a Sunday.
const NOVEMBER = new Date(2026, 10, 1)

function Grid(props: Partial<CalendarProps & { month?: Date }>) {
  return <Calendar month={NOVEMBER} {...(props as CalendarProps)} />
}

describe("Calendar markup", () => {
  test("a real grid: one row of column headers and a button per day", () => {
    const out = renderToStaticMarkup(<Grid />)
    expect(out).toContain('role="grid"')
    expect(out.match(/<th[^>]*scope="col"/g)).toHaveLength(7)
    // November 2026 has 30 days; the grid pads the last week with days of the next month.
    const days = [...out.matchAll(/<td[^>]*data-day="[^"]+"[^>]*>/g)]
    expect(days).toHaveLength(35)
    expect(days.filter((m) => !m[0].includes("data-outside"))).toHaveLength(30)
  })

  test("the picked day's cell is the selected gridcell", () => {
    const out = renderToStaticMarkup(<Grid defaultValue={new Date(2026, 10, 14)} />)
    expect(out).toMatch(/<td[^>]*aria-selected="true"[^>]*data-day="2026-11-14"/)
  })

  test("the caption is a polite live region between the navigation buttons", () => {
    const out = renderToStaticMarkup(<Grid />)
    expect(out).toMatch(/role="status"[^>]*aria-live="polite"[^>]*>.*November 2026/)
    expect(out).toMatch(/aria-label="Go to the Previous Month"/)
    expect(out).toMatch(/aria-label="Go to the Next Month"/)
  })

  test("the decorative carets are Phosphor svgs, hidden from screen readers", () => {
    expect(renderToStaticMarkup(<CalendarChevron orientation="left" />)).toMatch(/<svg[^>]* aria-hidden="true"/)
  })

  test("a disabled day is marked on its cell and its button", () => {
    const out = renderToStaticMarkup(<Grid disabled={(date) => date.getDay() === 0} />)
    expect(out).toMatch(/<td[^>]*data-disabled="true"/)
    expect(out).toMatch(/<button[^>]*disabled/)
  })
})

describe("Calendar in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const dayButtons = () => [...container.querySelectorAll("td[data-day] button")] as HTMLButtonElement[]

  test("a controlled empty value cannot accept a date without a parent update", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<Grid value={undefined} onValueChange={onValueChange} />))
    await act(async () => dayButtons()[0].click())
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(container.querySelector('[aria-selected="true"]')).toBeNull()
  })

  test("clearing a controlled value removes the selected day", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<Grid value={new Date(2026, 10, 14)} onValueChange={onValueChange} />))
    await act(async () => dayButtons()[0].click())
    await act(async () => root.render(<Grid value={undefined} onValueChange={onValueChange} />))
    expect(container.querySelector('[aria-selected="true"]')).toBeNull()
  })

  test("the initial month contains the default selection", async () => {
    await act(async () => root.render(<Calendar defaultValue={new Date(2030, 2, 14)} />))
    expect(container.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe("2030-03-14")
  })

  test("one day is tabbable; the arrow keys move focus inside the grid", async () => {
    await act(async () => root.render(<Grid />))
    const tabbable = dayButtons().filter((b) => b.tabIndex === 0)
    expect(tabbable).toHaveLength(1)
    // Picking a day moves the grid's own focus to it; the arrows move from there.
    const tenth = dayButtons().find((b) => b.closest("td")!.dataset.day === "2026-11-10")!
    await act(async () => tenth.click())
    await act(async () => tenth.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })))
    const eleventh = dayButtons().find((b) => b.closest("td")!.dataset.day === "2026-11-11")
    expect(document.activeElement).toBe(eleventh)
  })

  test("picking a day reports it through onValueChange and marks the cell", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<Grid onValueChange={onValueChange} />))
    const fourteenth = dayButtons().find((b) => b.closest("td")!.dataset.day === "2026-11-14")!
    await act(async () => fourteenth.click())
    expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 10, 14))
    expect(fourteenth.closest("td")!.getAttribute("aria-selected")).toBe("true")
  })

  test("a disabled day can't be picked", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<Grid onValueChange={onValueChange} disabled={(date) => date.getDate() > 15} />))
    const twentieth = dayButtons().find((b) => b.closest("td")!.dataset.day === "2026-11-20")!
    expect(twentieth.disabled).toBe(true)
    await act(async () => twentieth.click())
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("minDate and maxDate disable the days outside them", async () => {
    await act(async () =>
      root.render(<Grid month={NOVEMBER} minDate={new Date(2026, 10, 10)} maxDate={new Date(2026, 10, 20)} />)
    )
    const buttons = dayButtons()
    expect(buttons.find((b) => b.closest("td")!.dataset.day === "2026-11-05")!.disabled).toBe(true)
    expect(buttons.find((b) => b.closest("td")!.dataset.day === "2026-11-15")!.disabled).toBe(false)
    expect(buttons.find((b) => b.closest("td")!.dataset.day === "2026-11-25")!.disabled).toBe(true)
  })

  test("weekStartsOn moves Monday to the front of the header row", async () => {
    await act(async () => root.render(<Grid weekStartsOn={1} />))
    const headers = [...container.querySelectorAll("th")] as HTMLElement[]
    expect(headers[0].textContent).toMatch(/^Mo/)
    expect(headers[6].textContent).toMatch(/^Su/)
  })
})

describe("DatePicker in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const trigger = () => container.querySelector('[data-slot="date-picker-trigger"]') as HTMLButtonElement

  test("a controlled empty DatePicker waits for its parent to accept a selection", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<DatePicker value={undefined} onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    const day = document.querySelector("td[data-day]:not([data-outside]) button") as HTMLButtonElement
    await act(async () => day.click())
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(trigger().textContent).toBe("Pick a date")
  })

  test("a labeled field forwards its id and description to the trigger", async () => {
    await act(async () => root.render(<><label htmlFor="booking-date">Booking date</label><DatePicker id="booking-date" aria-describedby="date-help" /><p id="date-help">Choose a day</p></>))
    expect(trigger().id).toBe("booking-date")
    expect(trigger().getAttribute("aria-describedby")).toBe("date-help")
  })

  test("opening a selected date shows its month and names the dialog", async () => {
    await act(async () => root.render(<DatePicker defaultValue={new Date(2030, 2, 14)} />))
    await act(async () => trigger().click())
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute("aria-label")).toBeTruthy()
    expect(dialog?.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe("2030-03-14")
  })

  test("opening focuses the selected day; Escape returns focus to the trigger", async () => {
    await act(async () => root.render(<DatePicker defaultValue={new Date(2030, 2, 14)} />))
    await act(async () => trigger().click())
    expect(document.activeElement?.closest("td")?.getAttribute("data-day")).toBe("2030-03-14")
    await act(async () => document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
    expect(document.activeElement).toBe(trigger())
  })

  test("the trigger shows the placeholder until a date is picked, then the formatted date", async () => {
    await act(async () => root.render(<DatePicker placeholder="When does it start?" />))
    expect(trigger().textContent).toBe("When does it start?")
    await act(async () => trigger().click())
    const day = [...document.querySelectorAll("td[data-day]:not([data-outside]) button")] as HTMLButtonElement[]
    await act(async () => day[0].click())
    expect(trigger().textContent).not.toBe("When does it start?")
    expect(trigger().textContent).toMatch(/2026/)
  })

  test("opening the trigger opens a dialog; picking a day closes it", async () => {
    await act(async () => root.render(<DatePicker />))
    await act(async () => trigger().click())
    expect(document.querySelector('[data-slot="popover-content"]')).not.toBeNull()
    const day = [...document.querySelectorAll("td[data-day]:not([data-outside]) button")] as HTMLButtonElement[]
    await act(async () => day[0].click())
    expect(document.querySelector('[data-slot="popover-content"]')).toBeNull()
  })

  test("a picked date flows out through onValueChange", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<DatePicker onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    const day = [...document.querySelectorAll("td[data-day]:not([data-outside]) button")] as HTMLButtonElement[]
    await act(async () => day[0].click())
    const picked = day[0].closest("td")!.dataset.day
    expect(onValueChange).toHaveBeenCalledWith(new Date(`${picked}T00:00:00`))
  })

  test("disabled true disables the trigger itself", async () => {
    await act(async () => root.render(<DatePicker disabled />))
    expect(trigger().disabled).toBe(true)
  })
})

describe("Calendar classes", () => {
  test("the selected fill sits on the cell, the day button is the md control height", () => {
    expect(calendarDayClassName.split(" ")).toEqual(
      expect.arrayContaining(["aria-selected:bg-accent", "aria-selected:text-text-on-accent", "rounded-element"])
    )
    expect(calendarDayButtonClassName.split(" ")).toEqual(
      expect.arrayContaining(["h-element-md", "aspect-square", "focus-visible:focus-ring", "hover:overlay-hover"])
    )
  })

  test("today is underlined, never filled", () => {
    expect(calendarDayClassName).toContain("data-today:underline")
  })

  test("the trigger has the Input field look", () => {
    expect(datePickerTriggerClassName.split(" ")).toEqual(
      expect.arrayContaining([
        "h-element-md",
        "rounded-element",
        "border-border-control",
        "bg-background-sunken",
        "text-input",
        "focus-visible:focus-ring",
        "disabled:bg-background-disabled",
        "disabled:text-text-disabled",
      ])
    )
  })
})

describe("Calendar matches components/calendar.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const day = new Set([...calendarDayClassName.split(" "), ...calendarDayButtonClassName.split(" ")])
    const caption = new Set(calendarCaptionClassName.split(" "))
    const navButton = new Set(calendarNavButtonClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: new Set([...calendarRootClassName.split(" "), ...calendarMonthsClassName.split(" "), ...calendarMonthClassName.split(" "), ...calendarGridClassName.split(" ")]),
      label: caption,
      head: new Set(calendarWeekdayClassName.split(" ")),
      item: day,
      icon: navButton,
      trigger: new Set(datePickerTriggerClassName.split(" ")),
    }
    const missing = bindingsFor(calendarSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

describe("Calendar types", () => {
  test("the value props speak in Dates, both directions", () => {
    expectTypeOf<CalendarProps["onValueChange"]>().toEqualTypeOf<((date: Date | undefined) => void) | undefined>()
    expectTypeOf<DatePickerProps["onValueChange"]>().toEqualTypeOf<((date: Date | undefined) => void) | undefined>()
    expectTypeOf<NonNullable<CalendarProps["value"]>>().toEqualTypeOf<Date>()
    expectTypeOf<NonNullable<CalendarProps["weekStartsOn"]>>().toEqualTypeOf<WeekStartsOn>()
  })

  test("disabled takes a boolean or a function of one date", () => {
    expectTypeOf<CalendarProps["disabled"]>().toEqualTypeOf<boolean | ((date: Date) => boolean) | undefined>()
  })
})
