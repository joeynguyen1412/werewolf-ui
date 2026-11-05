// @vitest-environment jsdom
// Markup and token bindings, then picking days in jsdom. Checklist: WAI-ARIA APG grid pattern (one tab stop,
// arrow keys move focus, aria-selected on the picked cell).
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest"

import spec from "../../../components/calendar.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Calendar,
  CalendarChevron,
  calendarCaptionClassName,
  calendarCaptionLabelClassName,
  calendarDayButtonClassName,
  calendarDropdownClassName,
  calendarDropdownRootClassName,
  calendarDayClassName,
  calendarGridClassName,
  calendarMonthClassName,
  calendarMonthsClassName,
  calendarNavButtonClassName,
  calendarNavClassName,
  calendarRangeAnchorClassName,
  calendarRangeDayButtonClassName,
  calendarRangeDayClassName,
  calendarRangeEndClassName,
  calendarRangeMiddleClassName,
  calendarRangeStartClassName,
  calendarRootClassName,
  calendarWeekdayClassName,
  type CalendarProps,
  type DateRange,
  type WeekStartsOn,
} from "@/registry/werewolf/ui/calendar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const calendarSpec = spec as ComponentSpec

// A fixed month so every assertion can name its days. November 2026 starts on a Sunday.
const NOVEMBER = new Date(2026, 10, 1)

function Grid(props: Partial<CalendarProps & { month?: Date }>) {
  return <Calendar month={NOVEMBER} {...(props as CalendarProps)} />
}

type RangeProps = Extract<CalendarProps, { mode: "range" }>

function RangeGrid(props: Partial<RangeProps> & { month?: Date }) {
  return <Calendar month={NOVEMBER} {...props} mode="range" />
}

const nov = (day: number) => new Date(2026, 10, day)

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

  test("the caption is a polite live region between the navigation buttons, with month and year selects", () => {
    const out = renderToStaticMarkup(<Grid />)
    expect(out).toMatch(/role="status"[^>]*aria-live="polite"[^>]*>.*November 2026/)
    expect(out).toMatch(/aria-label="Choose the Month"/)
    expect(out).toMatch(/aria-label="Choose the Year"/)
    expect(out).toMatch(/aria-label="Go to the Previous Month"/)
    expect(out).toMatch(/aria-label="Go to the Next Month"/)
  })

  test("captionLayout label shows the month as text and has no selects", () => {
    const out = renderToStaticMarkup(<Grid captionLayout="label" />)
    expect(out).not.toContain("<select")
    expect(out).toMatch(/role="status"[^>]*aria-live="polite"[^>]*>November 2026</)
  })

  test("dropdown-months keeps the year as text", () => {
    const out = renderToStaticMarkup(<Grid captionLayout="dropdown-months" />)
    expect(out).toContain('aria-label="Choose the Month"')
    expect(out).not.toContain('aria-label="Choose the Year"')
    expect(out).toContain(">2026<")
  })

  test("the decorative carets are Tabler svgs, hidden from screen readers", () => {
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

  const setSelect = (select: HTMLSelectElement, value: string) => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(select, value)
    select.dispatchEvent(new Event("change", { bubbles: true }))
  }

  test("the month and year selects move the grid", async () => {
    await act(async () => root.render(<Calendar defaultMonth={NOVEMBER} />))
    const month = container.querySelector('select[aria-label="Choose the Month"]') as HTMLSelectElement
    const year = container.querySelector('select[aria-label="Choose the Year"]') as HTMLSelectElement
    expect(month.value).toBe("10")
    expect(year.value).toBe("2026")
    await act(async () => setSelect(month, "0"))
    expect(container.querySelector('[role="status"]')?.textContent).toBe("January 2026")
    await act(async () => setSelect(container.querySelector('select[aria-label="Choose the Year"]') as HTMLSelectElement, "2027"))
    expect(container.querySelector('[role="status"]')?.textContent).toBe("January 2027")
    expect(container.querySelector('td[data-day="2027-01-15"]')).not.toBeNull()
  })

  test("the month and year selects take clicks unless navigation is disabled", async () => {
    const disabledOnly = (className: string) =>
      className.split(" ").filter((name) => name.includes("pointer-events-none") || name.includes("text-icon-disabled"))
    expect(disabledOnly(calendarDropdownRootClassName).length).toBeGreaterThan(0)
    for (const name of disabledOnly(calendarDropdownRootClassName)) expect(name).toMatch(/^data-\[disabled=true\]:/)

    await act(async () => root.render(<Calendar defaultMonth={NOVEMBER} />))
    const roots = [...container.querySelectorAll("select")].map((select) => select.parentElement!)
    expect(roots).toHaveLength(2)
    for (const dropdownRoot of roots) expect(dropdownRoot.getAttribute("data-disabled")).toBe("false")

    await act(async () => root.render(<Calendar defaultMonth={NOVEMBER} disableNavigation />))
    for (const select of container.querySelectorAll("select")) {
      expect(select.parentElement!.getAttribute("data-disabled")).toBe("true")
    }
  })

  test("minDate and maxDate limit the month and year selects", async () => {
    await act(async () =>
      root.render(<Calendar month={NOVEMBER} minDate={new Date(2026, 10, 1)} maxDate={new Date(2027, 0, 31)} />)
    )
    const month = container.querySelector('select[aria-label="Choose the Month"]') as HTMLSelectElement
    const year = container.querySelector('select[aria-label="Choose the Year"]') as HTMLSelectElement
    expect(month.querySelector('option[value="9"]')?.hasAttribute("disabled")).toBe(true)
    expect(month.querySelector('option[value="10"]')?.hasAttribute("disabled")).toBe(false)
    expect(month.querySelector('option[value="11"]')?.hasAttribute("disabled")).toBe(false)
    expect([...year.options].map((option) => option.value)).toEqual(["2026", "2027"])
  })

  test("weekStartsOn moves Monday to the front of the header row", async () => {
    await act(async () => root.render(<Grid weekStartsOn={1} />))
    const headers = [...container.querySelectorAll("th")] as HTMLElement[]
    expect(headers[0].textContent).toMatch(/^Mo/)
    expect(headers[6].textContent).toMatch(/^Su/)
  })
})

describe("Calendar range mode", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    // The grid shows November 2026. Pin today outside it, so no day in the fixture gets the "Today" prefix.
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 0, 15))
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    vi.useRealTimers()
  })

  const cell = (iso: string) => container.querySelector(`td[data-day="${iso}"]`) as HTMLElement
  const button = (iso: string) => cell(iso).querySelector("button") as HTMLButtonElement
  const classes = (iso: string) => cell(iso).className.split(" ")
  const click = (iso: string) => act(async () => button(iso).click())

  test("the first click sets the start, the second the end, and a third starts a new range", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<RangeGrid onValueChange={onValueChange} />))
    await click("2026-11-05")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(5), to: undefined })
    await click("2026-11-10")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(5), to: nov(10) })
    await click("2026-11-20")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(20), to: undefined })
    expect(onValueChange).toHaveBeenCalledTimes(3)
  })

  test("an earlier second day becomes the start, so the range is always in date order", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<RangeGrid onValueChange={onValueChange} />))
    await click("2026-11-10")
    await click("2026-11-05")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(5), to: nov(10) })
  })

  test("the same day twice is a one-day range, and a third click on it clears it", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<RangeGrid onValueChange={onValueChange} />))
    await click("2026-11-07")
    await click("2026-11-07")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(7), to: nov(7) })
    await click("2026-11-07")
    expect(onValueChange).toHaveBeenLastCalledWith(undefined)
    expect(container.querySelector('[aria-selected="true"]')).toBeNull()
  })

  test("a second click across a disabled day starts a new range instead", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<RangeGrid onValueChange={onValueChange} disabled={(date) => date.getDate() === 8} />))
    await click("2026-11-05")
    await click("2026-11-10")
    expect(onValueChange).toHaveBeenLastCalledWith({ from: nov(10), to: undefined })
  })

  test("the band: middle days carry the range classes and aria-selected, the ends the accent fill", async () => {
    // Nov 5 (Thursday) to Nov 10 (Tuesday) crosses the week break after Saturday Nov 7.
    await act(async () => root.render(<RangeGrid defaultValue={{ from: nov(5), to: nov(10) }} />))
    for (const day of ["06", "07", "08", "09"]) {
      const iso = `2026-11-${day}`
      expect(cell(iso).getAttribute("aria-selected"), iso).toBe("true")
      expect(classes(iso), iso).toEqual(expect.arrayContaining(calendarRangeMiddleClassName.split(" ")))
      expect(classes(iso), iso).not.toContain("bg-accent")
      // No corners in the band, also at both ends of a week row.
      expect(cell(iso).className, iso).not.toMatch(/rounded/)
    }
    expect(classes("2026-11-05")).toEqual(expect.arrayContaining(calendarRangeStartClassName.split(" ")))
    expect(classes("2026-11-05")).not.toContain("bg-accent-muted")
    expect(classes("2026-11-10")).toEqual(expect.arrayContaining(calendarRangeEndClassName.split(" ")))
    expect(cell("2026-11-11").hasAttribute("aria-selected")).toBe(false)
    expect(cell("2026-11-11").className).not.toMatch(/bg-/)
  })

  test("a start without an end looks like a single pick", async () => {
    await act(async () => root.render(<RangeGrid defaultValue={{ from: nov(5) }} />))
    expect(classes("2026-11-05")).toEqual(expect.arrayContaining(calendarRangeAnchorClassName.split(" ")))
    expect(classes("2026-11-05")).not.toContain("bg-accent-muted")
    expect(button("2026-11-05").hasAttribute("data-range-end")).toBe(true)
  })

  test("the two end buttons are named as the start and end of the range; the middle is not", async () => {
    await act(async () => root.render(<RangeGrid defaultValue={{ from: nov(5), to: nov(10) }} />))
    expect(button("2026-11-05").getAttribute("aria-label")).toBe("Thursday, November 5th, 2026, selected, start of range")
    expect(button("2026-11-10").getAttribute("aria-label")).toBe("Tuesday, November 10th, 2026, selected, end of range")
    expect(button("2026-11-07").getAttribute("aria-label")).toBe("Saturday, November 7th, 2026, selected")
    // The ends take the on-accent overlays through data-range-end; the muted middle keeps the neutral ones.
    expect(button("2026-11-05").hasAttribute("data-range-end")).toBe(true)
    expect(button("2026-11-10").hasAttribute("data-range-end")).toBe(true)
    expect(button("2026-11-07").hasAttribute("data-range-end")).toBe(false)
  })

  test("the end words follow rangeStartLabel and rangeEndLabel; a one-day range gets both", async () => {
    await act(async () =>
      root.render(<RangeGrid defaultValue={{ from: nov(5), to: nov(10) }} rangeStartLabel="arrival" rangeEndLabel="departure" />)
    )
    expect(button("2026-11-05").getAttribute("aria-label")).toMatch(/, arrival$/)
    expect(button("2026-11-10").getAttribute("aria-label")).toMatch(/, departure$/)
    // A new key mounts a fresh calendar, since defaultValue only applies on mount.
    await act(async () => root.render(<RangeGrid key="one-day" defaultValue={{ from: nov(7), to: nov(7) }} />))
    expect(button("2026-11-07").getAttribute("aria-label")).toMatch(/, start of range, end of range$/)
  })

  test("single mode adds no range words or attributes", async () => {
    await act(async () => root.render(<Grid defaultValue={nov(5)} />))
    expect(button("2026-11-05").getAttribute("aria-label")).toBe("Thursday, November 5th, 2026, selected")
    expect(button("2026-11-05").hasAttribute("data-range-end")).toBe(false)
  })

  test("numberOfMonths renders a grid per month, and the arrow keys cross into the next one", async () => {
    await act(async () => root.render(<Grid numberOfMonths={2} />))
    const grids = container.querySelectorAll('[role="grid"]')
    expect(grids).toHaveLength(2)
    // Each grid pads its weeks with hidden cells of the next month, so look up the day in its own grid.
    const firstDecember = () => grids[1].querySelector('td[data-day="2026-12-01"] button') as HTMLButtonElement
    expect(firstDecember()).not.toBeNull()
    await click("2026-11-30")
    await act(async () => button("2026-11-30").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })))
    expect(document.activeElement).toBe(firstDecember())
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

  test("today has an outline on the day button in both modes, separate from selection and focus", () => {
    for (const className of [calendarDayButtonClassName, calendarRangeDayButtonClassName]) {
      expect(className.split(" ")).toEqual(expect.arrayContaining(["border", "border-transparent", "[[data-today]_&]:border-current", "focus-visible:focus-ring"]))
      expect(className).not.toContain("underline")
      expect(className).not.toMatch(/\[\[data-today\]_&\]:bg-/)
    }
  })

  test("range mode moves the fill from aria-selected to the range classes", () => {
    expect(calendarRangeDayClassName).not.toMatch(/aria-selected|rounded|bg-/)
    expect(calendarRangeDayButtonClassName).not.toContain("[[data-selected]_&]")
    expect(calendarRangeDayButtonClassName.split(" ")).toEqual(
      expect.arrayContaining(["data-range-end:hover:overlay-hover-on-accent", "data-range-end:active:overlay-pressed-on-accent", "hover:overlay-hover"])
    )
    expect(calendarRangeMiddleClassName.split(" ")).toEqual(["bg-accent-muted", "text-text-on-muted"])
    // The ends are square toward the band: each rounds one logical side only.
    expect(calendarRangeStartClassName.split(" ")).toEqual(["rounded-s-element", "bg-accent", "text-text-on-accent"])
    expect(calendarRangeEndClassName.split(" ")).toEqual(["rounded-e-element", "bg-accent", "text-text-on-accent"])
  })

  test("months sit side by side from sm and the navigation row is the caption's height", () => {
    expect(calendarMonthsClassName.split(" ")).toEqual(expect.arrayContaining(["flex-col", "sm:flex-row"]))
    // The sm buttons center on the md caption row instead of hanging from its top.
    expect(calendarNavClassName.split(" ")).toContain("h-element-md")
    expect(calendarCaptionClassName.split(" ")).toContain("h-element-md")
    expect(calendarCaptionLabelClassName.split(" ")).toEqual(expect.arrayContaining(["text-sm", "font-medium"]))
    expect(calendarDropdownRootClassName.split(" ")).toEqual(
      expect.arrayContaining(["h-element-md", "min-w-(--size-target-min)", "hover:overlay-hover", "has-focus-visible:focus-ring"])
    )
    expect(calendarDropdownClassName).toContain("opacity-0")
  })

  test("a disabled month caret takes the disabled icon color", () => {
    // The svg has its own color class, so the disabled color has to target the svg too.
    expect(calendarNavButtonClassName.split(" ")).toContain("aria-disabled:[&_svg]:text-icon-disabled")
  })
})

describe("Calendar matches components/calendar.spec.json", () => {
  test("every bound token is a class on its part", () => {
    const day = new Set([...calendarDayClassName.split(" "), ...calendarDayButtonClassName.split(" ")])
    const caption = new Set([...calendarCaptionClassName.split(" "), ...calendarCaptionLabelClassName.split(" ")])
    const navButton = new Set(calendarNavButtonClassName.split(" "))
    const byPart: Record<string, Set<string>> = {
      root: new Set([...calendarRootClassName.split(" "), ...calendarMonthsClassName.split(" "), ...calendarMonthClassName.split(" "), ...calendarGridClassName.split(" ")]),
      label: caption,
      head: new Set(calendarWeekdayClassName.split(" ")),
      item: day,
      icon: navButton,
      range: new Set(calendarRangeMiddleClassName.split(" ")),
    }
    const missing = bindingsFor(calendarSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

describe("Calendar types", () => {
  test("without a mode the value props speak in Dates, both directions", () => {
    type SingleProps = Extract<CalendarProps, { mode?: "single" }>
    expectTypeOf<SingleProps["onValueChange"]>().toEqualTypeOf<((date: Date | undefined) => void) | undefined>()
    expectTypeOf<NonNullable<SingleProps["value"]>>().toEqualTypeOf<Date>()
    expectTypeOf<NonNullable<CalendarProps["weekStartsOn"]>>().toEqualTypeOf<WeekStartsOn>()
    // A week starts on Sunday or Monday, nothing else.
    expectTypeOf<WeekStartsOn>().toEqualTypeOf<0 | 1>()
  })

  test("mode range narrows the value props to DateRange", () => {
    expectTypeOf<RangeProps["onValueChange"]>().toEqualTypeOf<((range: DateRange | undefined) => void) | undefined>()
    expectTypeOf<NonNullable<RangeProps["value"]>>().toEqualTypeOf<DateRange>()
    expectTypeOf<NonNullable<RangeProps["defaultValue"]>>().toEqualTypeOf<DateRange>()
    // The compiler rejects a Date with mode range, and range-only props without it.
    // @ts-expect-error a Date is not a range
    void (<Calendar mode="range" value={new Date()} />)
    // @ts-expect-error the range labels need mode range
    void (<Calendar rangeStartLabel="from" />)
    void (<Calendar mode="range" onValueChange={(range) => range?.from?.getDate()} />)
  })

  test("disabled takes a boolean or a function of one date", () => {
    expectTypeOf<CalendarProps["disabled"]>().toEqualTypeOf<boolean | ((date: Date) => boolean) | undefined>()
  })
})
