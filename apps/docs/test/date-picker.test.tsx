// @vitest-environment jsdom
// The trigger, then opening, picking and closing in jsdom. Checklist: WAI-ARIA APG date picker dialog (the trigger
// opens a named dialog, focus moves to a day, Escape and a pick return focus to the trigger).
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { CalendarBlankIcon } from "@phosphor-icons/react"
import { afterEach, beforeEach, describe, expect, expectTypeOf, test, vi } from "vitest"

import spec from "../../../components/date-picker.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { type CalendarProps } from "@/registry/werewolf/ui/calendar"
import { DatePicker, datePickerTriggerClassName, type DatePickerProps } from "@/registry/werewolf/ui/date-picker"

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

  test("the trigger icon is the plain calendar, with no date drawn inside", async () => {
    await act(async () => root.render(<DatePicker />))
    const blank = renderToStaticMarkup(<CalendarBlankIcon size={16} weight="regular" />).match(/ d="([^"]+)"/)![1]
    expect(trigger().querySelector("svg path")?.getAttribute("d")).toBe(blank)
  })
})

describe("DatePicker classes", () => {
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

describe("DatePicker matches components/date-picker.spec.json", () => {
  test("every bound token is a class on its part", () => {
    // The icon is styled from the trigger's own classes, so both parts read the same class list.
    const trigger = new Set(datePickerTriggerClassName.split(" "))
    const byPart: Record<string, Set<string>> = { root: trigger, icon: trigger }
    const missing = bindingsFor(datePickerSpec, {})
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

describe("DatePicker types", () => {
  test("the value props are Calendar's", () => {
    expectTypeOf<DatePickerProps["onValueChange"]>().toEqualTypeOf<((date: Date | undefined) => void) | undefined>()
    expectTypeOf<DatePickerProps["value"]>().toEqualTypeOf<CalendarProps["value"]>()
    expectTypeOf<DatePickerProps["disabled"]>().toEqualTypeOf<CalendarProps["disabled"]>()
  })
})
