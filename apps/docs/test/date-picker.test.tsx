// @vitest-environment jsdom
// Checked against the WAI-ARIA APG date picker dialog pattern: a named dialog, focus on a day when it opens, and
// focus back on the trigger after Escape or a pick.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { vi as viLocale } from "react-day-picker/locale"
import { IconCalendar } from "@tabler/icons-react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest"

import spec from "../../../components/date-picker.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { type CalendarProps, type DateRange } from "@/registry/werewolf/ui/calendar"
import { DatePicker, datePickerTriggerClassNames, type DatePickerProps } from "@/registry/werewolf/ui/date-picker"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const datePickerSpec = spec as ComponentSpec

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
    expect(trigger().getAttribute("aria-describedby")?.split(" ")).toContain("date-help")
  })

  test("a labeled trigger keeps the picked date in its description", async () => {
    await act(async () =>
      root.render(<><label htmlFor="booking-date">Booking date</label><DatePicker id="booking-date" aria-describedby="date-help" defaultValue={new Date(2030, 2, 14)} /><p id="date-help">Choose a day</p></>)
    )
    const ids = trigger().getAttribute("aria-describedby")!.split(" ")
    const texts = ids.map((id) => document.getElementById(id)?.textContent)
    // The date first, then the caller's hint.
    expect(texts).toEqual(["March 14th, 2030", "Choose a day"])
  })

  test("an unlabeled trigger is named by its text, so nothing repeats it in the description", async () => {
    await act(async () => root.render(<DatePicker defaultValue={new Date(2030, 2, 14)} />))
    expect(trigger().hasAttribute("aria-describedby")).toBe(false)
  })

  test("opening a selected date shows its month and names the dialog", async () => {
    await act(async () => root.render(<DatePicker defaultValue={new Date(2030, 2, 14)} />))
    await act(async () => trigger().click())
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute("aria-label")).toBeTruthy()
    expect(dialog?.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe("2030-03-14")
  })

  test("Vietnamese locale translates navigation and today's selected-day accessible name", async () => {
    await act(async () => root.render(<DatePicker locale={viLocale} defaultValue={new Date()} />))
    await act(async () => trigger().click())
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.querySelector('[aria-label="Đến tháng trước"]')).not.toBeNull()
    expect(dialog.querySelector('[aria-label="Đến tháng tiếp theo"]')).not.toBeNull()
    const selected = dialog.querySelector('td[aria-selected="true"] button')!
    expect(selected.getAttribute("aria-label")).toMatch(/^Hôm nay, .*, đã chọn$/)
    expect(dialog.innerHTML).not.toMatch(/Go to the|Today|selected,/)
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
    const year = day[0].closest("td")!.dataset.day!.slice(0, 4)
    await act(async () => day[0].click())
    expect(trigger().textContent).not.toBe("When does it start?")
    expect(year).toMatch(/^\d{4}$/)
    expect(trigger().textContent).toContain(year)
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

  test("aria-invalid reaches the trigger, which draws the danger border", async () => {
    await act(async () => root.render(<DatePicker aria-invalid />))
    expect(trigger().getAttribute("aria-invalid")).toBe("true")
  })

  test("the trigger icon is the plain calendar, with no date drawn inside", async () => {
    await act(async () => root.render(<DatePicker />))
    const blank = renderToStaticMarkup(<IconCalendar size={16} />).match(/ d="([^"]+)"/)![1]
    expect(trigger().querySelector("svg path")?.getAttribute("d")).toBe(blank)
  })
})

describe("DatePicker in range mode", () => {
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
  const popover = () => document.querySelector('[data-slot="popover-content"]')
  const day = (iso: string) => document.querySelector(`td[data-day="${iso}"] button`) as HTMLButtonElement
  const nov = (d: number) => new Date(2026, 10, d)
  const escape = () =>
    act(async () => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))

  test("the popover stays open after the start, then closes after the end with one onValueChange", async () => {
    const onValueChange = vi.fn()
    // The previous range only sets the month the popover opens on.
    await act(async () => root.render(<DatePicker mode="range" defaultValue={{ from: nov(1), to: nov(2) }} onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    await act(async () => day("2026-11-05").click())
    expect(popover()).not.toBeNull()
    expect(onValueChange).not.toHaveBeenCalled()
    await act(async () => day("2026-11-10").click())
    expect(popover()).toBeNull()
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(onValueChange).toHaveBeenCalledWith({ from: nov(5), to: nov(10) })
    expect(trigger().textContent).toBe("Nov 5, 2026 \u2013 Nov 10, 2026")
  })

  test("Escape with only a start sends nothing and keeps the previous value", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<DatePicker mode="range" defaultValue={{ from: nov(3), to: nov(14) }} onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    // The draft starts from the value, so the first click after a complete range starts a new one.
    await act(async () => day("2026-11-20").click())
    expect(popover()).not.toBeNull()
    await escape()
    expect(popover()).toBeNull()
    expect(onValueChange).not.toHaveBeenCalled()
    expect(trigger().textContent).toBe("Nov 3, 2026 \u2013 Nov 14, 2026")
    await act(async () => trigger().click())
    expect(day("2026-11-03").closest("td")!.getAttribute("aria-selected")).toBe("true")
    expect(day("2026-11-20").closest("td")!.hasAttribute("aria-selected")).toBe(false)
  })

  test("the trigger shows both ends of a range, and one date for a one-day range", async () => {
    await act(async () => root.render(<DatePicker mode="range" value={{ from: nov(3), to: nov(14) }} />))
    expect(trigger().textContent).toBe("Nov 3, 2026 \u2013 Nov 14, 2026")
    await act(async () => root.render(<DatePicker mode="range" value={{ from: nov(3), to: nov(3) }} />))
    expect(trigger().textContent).toBe("Nov 3, 2026")
    await act(async () => root.render(<DatePicker mode="range" value={undefined} placeholder="Check-in to check-out" />))
    expect(trigger().textContent).toBe("Check-in to check-out")
  })

  test("a controlled empty range waits for its parent, like single mode", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<DatePicker mode="range" value={undefined} onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    const days = [...document.querySelectorAll("td[data-day]:not([data-outside]) button")] as HTMLButtonElement[]
    await act(async () => days[0].click())
    await act(async () => days[3].click())
    expect(onValueChange).toHaveBeenCalledOnce()
    expect(trigger().textContent).toBe("Pick a date")
  })

  test("clearing a one-day range sends undefined", async () => {
    const onValueChange = vi.fn()
    await act(async () => root.render(<DatePicker mode="range" defaultValue={{ from: nov(3), to: nov(3) }} onValueChange={onValueChange} />))
    await act(async () => trigger().click())
    await act(async () => day("2026-11-03").click())
    expect(onValueChange).toHaveBeenCalledWith(undefined)
    await escape()
    expect(trigger().textContent).toBe("Pick a date")
  })

  test("the open calendar selects a month and a year, unless captionLayout is label", async () => {
    await act(async () => root.render(<DatePicker />))
    await act(async () => trigger().click())
    expect(document.querySelector('[aria-label="Choose the Month"]')).not.toBeNull()
    expect(document.querySelector('[aria-label="Choose the Year"]')).not.toBeNull()
    // The popover stays open across this render, so the caption change shows without another click.
    await act(async () => root.render(<DatePicker captionLayout="label" />))
    expect(document.querySelector('[data-slot="popover-content"] select')).toBeNull()
  })

  test("numberOfMonths and the range end words reach the Calendar", async () => {
    await act(async () =>
      root.render(
        <DatePicker mode="range" numberOfMonths={2} defaultValue={{ from: nov(5), to: nov(10) }} rangeStartLabel="arrival" rangeEndLabel="departure" />
      )
    )
    await act(async () => trigger().click())
    expect(document.querySelectorAll('[data-slot="popover-content"] [role="grid"]')).toHaveLength(2)
    expect(day("2026-11-05").getAttribute("aria-label")).toMatch(/, arrival$/)
    expect(day("2026-11-10").getAttribute("aria-label")).toMatch(/, departure$/)
  })
})

describe("DatePicker classes", () => {
  test("the trigger has the Input field look", () => {
    expect(datePickerTriggerClassNames.md.split(" ")).toEqual(
      expect.arrayContaining([
        "h-element-md",
        "rounded-element",
        "border-border-strong",
        "bg-background-well",
        "text-input",
        "hover:border-border-control",
        "focus-visible:border-focus-ring",
        "focus-visible:ring-border",
        "disabled:border-dashed",
        "disabled:text-text-disabled",
        "aria-invalid:border-border-danger",
      ])
    )
  })
})

describe("DatePicker matches components/date-picker.spec.json", () => {
  const sizes = datePickerSpec.props.size.values as (keyof typeof datePickerTriggerClassNames)[]

  test.each(sizes)("size=%s: every bound token is a class on its part", (size) => {
    const trigger = new Set(datePickerTriggerClassNames[size].split(" "))
    const byPart: Record<string, Set<string>> = { root: trigger, icon: trigger, hitArea: trigger }
    const missing = bindingsFor(datePickerSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("each size renders its height class and the icon steps up in xl", () => {
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    for (const size of sizes) {
      const out = renderToStaticMarkup(<DatePicker size={size} />)
      expect(out).toContain(`h-element-${size}`)
      expect(out).toMatch(new RegExp(`<svg[^>]*width="${size === "xl" ? 20 : 16}"`))
    }
    expect(renderToStaticMarkup(<DatePicker />)).toContain("h-element-md")
  })
})

describe("DatePicker types", () => {
  test("the value props are Calendar's, narrowed by mode", () => {
    type Single = Extract<DatePickerProps, { mode?: "single" }>
    type Range = Extract<DatePickerProps, { mode: "range" }>
    expectTypeOf<Single["onValueChange"]>().toEqualTypeOf<((date: Date | undefined) => void) | undefined>()
    expectTypeOf<Single["value"]>().toEqualTypeOf<Extract<CalendarProps, { mode?: "single" }>["value"]>()
    expectTypeOf<Range["onValueChange"]>().toEqualTypeOf<((range: DateRange | undefined) => void) | undefined>()
    expectTypeOf<Range["value"]>().toEqualTypeOf<DateRange | undefined>()
    expectTypeOf<DatePickerProps["disabled"]>().toEqualTypeOf<CalendarProps["disabled"]>()
    expectTypeOf<DatePickerProps["captionLayout"]>().toEqualTypeOf<CalendarProps["captionLayout"]>()
    // @ts-expect-error a Date is not a range
    void (<DatePicker mode="range" value={new Date()} />)
  })
})
