import { describe, expect, test, vi } from "vitest"

import { Calendar } from "@/registry/werewolf/angular/ui/calendar"
import { ColorPicker } from "@/registry/werewolf/angular/ui/color-picker"
import { DatePicker } from "@/registry/werewolf/angular/ui/date-picker"
import { Field, FieldControl, FieldError, FieldLabel } from "@/registry/werewolf/angular/ui/field"
import { Label } from "@/registry/werewolf/angular/ui/label"
import { Slider } from "@/registry/werewolf/angular/ui/slider"
import { TimePicker } from "@/registry/werewolf/angular/ui/time-picker"
import { $, change, key, show, type, wait } from "./helpers/act"

const slot = (name: string) => `[data-slot="${name}"]`
const all = <T extends HTMLElement = HTMLElement>(host: ParentNode, selector: string) => [...host.querySelectorAll<T>(selector)]
const pointer = (target: EventTarget, name: string, init: MouseEventInit = {}) => target.dispatchEvent(Object.assign(new MouseEvent(name, { bubbles: true, cancelable: true, ...init }), { pointerType: "mouse", pointerId: 1 }))
/** Gives an element a size, which jsdom never does. */
const sized = (element: HTMLElement, width: number, height: number) => (element.getBoundingClientRect = () => ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0 }) as DOMRect)
const DAY = new Date(2026, 11, 9)

describe("Slider", () => {
  const thumbs = (host: HTMLElement) => all(host, '[role="slider"]')
  test("keys move the value, commit it, and show it over the thumb", () => {
    const { host, state, draw } = show([Slider], '<ww-slider aria-label="Price" step="10" [(value)]="value" [formatValue]="money" (valueCommit)="commits.push($event)" />', { value: [40], commits: [] as number[][], money: (value: number) => `$${value}` })
    const [thumb] = thumbs(host)
    const press = (name: string) => (key(thumb, name), draw(), state.value)
    // A focus event alone, as a pointer press gives it: no tooltip until a key moves the value.
    thumb.dispatchEvent(new FocusEvent("focus"))
    draw()
    expect($(host, slot("slider-value"))).toBeNull()
    expect(press("ArrowRight")).toEqual([50])
    expect(thumb.getAttribute("aria-valuenow")).toBe("50")
    expect(thumb.getAttribute("aria-valuetext")).toBe("$50")
    expect($(host, slot("slider-value")).textContent).toBe("$50")
    expect(press("ArrowDown")).toEqual([40])
    expect(press("End")).toEqual([100])
    expect(press("PageDown")).toEqual([0])
    expect(press("ArrowLeft")).toEqual([0])
    expect(state.commits).toEqual([[50], [40], [100], [0], [0]])
    thumb.dispatchEvent(new FocusEvent("blur"))
    draw()
    expect($(host, slot("slider-value"))).toBeNull()
  })

  test("two thumbs keep the gap between them, and follow a thumb that passes the other", () => {
    const { host, state, fixture, draw } = show([Slider], '<ww-slider aria-label="Price" step="10" [minStepsBetweenThumbs]="gap" [(value)]="value" name="price" />', { value: [40, 50], gap: 1 })
    key(thumbs(host)[0], "ArrowRight")
    expect(state.value).toEqual([40, 50])
    change(fixture, { gap: 0 })
    key(thumbs(host)[1], "Home")
    draw()
    expect(all<HTMLInputElement>(host, 'input[name="price[]"]').map((field) => field.value)).toEqual(["0", "50"])
  })

  test("a press moves the nearest thumb and a drag follows, committed once let go", () => {
    const { host, state, draw } = show([Slider], '<ww-slider aria-label="Price" [(value)]="value" (valueCommit)="commits.push($event)" />', { value: [20, 80], commits: [] as number[][] })
    const root = $(host, slot("slider"))
    sized(root, 100, 10)
    pointer(root, "pointerdown", { clientX: 70 })
    draw()
    expect(state.value).toEqual([20, 70])
    expect(document.activeElement).toBe(thumbs(host)[1])
    expect(root.hasAttribute("data-pressing")).toBe(true)
    pointer(document, "pointermove", { clientX: 61 })
    draw()
    expect(root.hasAttribute("data-dragging")).toBe(true)
    // Past the other thumb the values stay in order and the one that was grabbed keeps moving.
    pointer(document, "pointermove", { clientX: 10 })
    expect(state.value).toEqual([10, 20])
    pointer(document, "pointermove", { clientX: 5 })
    expect([state.value, state.commits]).toEqual([[5, 20], []])
    pointer(document, "pointerup")
    draw()
    expect(state.commits).toEqual([[5, 20]])
    pointer(document, "pointermove", { clientX: 50 })
    expect(state.value).toEqual([5, 20])
    expect(root.hasAttribute("data-pressing")).toBe(false)
  })

  test("goes back to one thumb at min when the app clears it", () => {
    const { host, fixture } = show([Slider], '<ww-slider aria-label="Volume" min="10" [(value)]="value" />', { value: [40] as number[] | undefined })
    change(fixture, { value: undefined })
    expect(thumbs(host).map((thumb) => thumb.getAttribute("aria-valuenow"))).toEqual(["10"])
  })
})

const day = (iso: string) => $<HTMLButtonElement>(document, `td[data-day="${iso}"]:not([data-outside]) button`)
const grid = () => $(document, '[role="grid"]').getAttribute("aria-label")

describe("Calendar", () => {
  test("a click picks a day, a second click unpicks it, and undefined clears it", () => {
    const { state, fixture, draw } = show([Calendar], '<ww-calendar [(value)]="value" />', { value: DAY as Date | undefined })
    const picked = () => all(document, "td[data-selected]").map((cell) => cell.dataset["day"])
    day("2026-12-15").click()
    draw()
    expect(state.value).toEqual(new Date(2026, 11, 15))
    day("2026-12-15").click()
    draw()
    expect([state.value, picked()]).toEqual([undefined, []])
    change(fixture, { value: DAY })
    expect(picked()).toEqual(["2026-12-09"])
    change(fixture, { value: undefined })
    expect(picked()).toEqual([])
  })

  test("range: start, end in date order, then a new start; never across a disabled day", () => {
    const { state, draw } = show([Calendar], '<ww-calendar mode="range" [(value)]="value" [disabled]="closed" />', { value: { from: DAY } as object, closed: (date: Date) => date.getDate() === 22 })
    const pick = (iso: string) => (day(iso).click(), draw(), state.value)
    expect(pick("2026-12-04")).toEqual({ from: new Date(2026, 11, 4), to: DAY })
    expect(day("2026-12-04").getAttribute("aria-label")).toBe("Friday, December 4th, 2026, selected, start of range")
    expect(pick("2026-12-20")).toEqual({ from: new Date(2026, 11, 20), to: undefined })
    expect(pick("2026-12-24")).toEqual({ from: new Date(2026, 11, 24), to: undefined })
    expect(day("2026-12-22").disabled).toBe(true)
  })

  test("arrow keys move focus and page to the next month", async () => {
    const { fixture } = show([Calendar], '<ww-calendar autofocus [value]="value" />', { value: new Date(2026, 11, 30) })
    await fixture.whenStable()
    expect(document.activeElement).toBe(day("2026-12-30"))
    key(day("2026-12-30"), "ArrowDown")
    await fixture.whenStable()
    expect(grid()).toBe("January 2027")
    expect(document.activeElement).toBe(day("2027-01-06"))
    key(day("2027-01-06"), "PageUp", { shiftKey: true })
    await fixture.whenStable()
    expect(document.activeElement).toBe(day("2026-01-06"))
    expect(all(document, 'td button[tabindex="0"]')).toHaveLength(1)
  })

  test("the previous button stops at minDate's month, and the month select moves the grid", () => {
    const { host, draw } = show([Calendar], '<ww-calendar [value]="value" [minDate]="min" />', { value: DAY, min: new Date(2026, 10, 2) })
    const previous = $(host, '[aria-label="Go to the Previous Month"]')
    previous.click()
    draw()
    expect(grid()).toBe("November 2026")
    expect(previous.getAttribute("aria-disabled")).toBe("true")
    const month = $<HTMLSelectElement>(host, 'select[aria-label="Choose the Month"]')
    expect([month.value, $<HTMLSelectElement>(host, 'select[aria-label="Choose the Year"]').value]).toEqual(["10", "2026"])
    month.value = "11"
    month.dispatchEvent(new Event("change", { bubbles: true }))
    draw()
    expect(grid()).toBe("December 2026")
  })
})

describe("DatePicker", () => {
  const trigger = () => $<HTMLButtonElement>(document, slot("date-picker-trigger"))
  test("a picked date closes the panel and shows in the field", async () => {
    const { state, draw } = show([DatePicker], '<ww-date-picker id="due" [(value)]="value" />', { value: DAY })
    expect(trigger().id).toBe("due")
    expect(document.getElementById(trigger().getAttribute("aria-describedby")!)!.textContent).toBe("December 9th, 2026")
    trigger().click()
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(day("2026-12-09")))
    day("2026-12-15").click()
    draw()
    expect(state.value).toEqual(new Date(2026, 11, 15))
    expect(trigger().textContent!.trim()).toBe("December 15th, 2026")
    await vi.waitFor(() => expect($(document, slot("calendar"))).toBeNull())
  })

  test("a range reaches the app once it is complete", () => {
    const { state, draw } = show([DatePicker], '<ww-date-picker mode="range" [(value)]="value" />', { value: { from: DAY, to: DAY } as object })
    trigger().click()
    draw()
    day("2026-12-03").click()
    draw()
    expect(state.value).toEqual({ from: DAY, to: DAY })
    day("2026-12-05").click()
    draw()
    expect(state.value).toEqual({ from: new Date(2026, 11, 3), to: new Date(2026, 11, 5) })
    expect(trigger().textContent!.trim()).toBe("Dec 3, 2026 \u2013 Dec 5, 2026")
  })

  test.each([
    ["DatePicker", DatePicker, "<ww-date-picker wwFieldControl />", "date-picker-trigger"],
    ["TimePicker", TimePicker, "<ww-time-picker wwFieldControl />", "time-picker-trigger"],
  ])("%s reads the Field around it", async (_, type, control, name) => {
    const { host, fixture } = show([type, Field, FieldControl, FieldError, FieldLabel, Label], `<div wwField [disabled]="disabled"><ww-label wwFieldLabel>Due</ww-label>${control}<ww-field-error>Pick one</ww-field-error></div>`, { disabled: false })
    await fixture.whenStable()
    const field = $<HTMLButtonElement>(host, slot(name))
    expect($<HTMLLabelElement>(host, "label").htmlFor).toBe(field.id)
    expect(field.getAttribute("aria-invalid")).toBe("true")
    // The label names the button, so what it shows joins the description.
    expect(field.getAttribute("aria-describedby")).toBe(`${field.querySelector("span")!.id} ${$(host, slot("field-error")).id}`)
    change(fixture, { disabled: true })
    await fixture.whenStable()
    expect(field.disabled).toBe(true)
  })

  test("a function disables days, not the field", () => {
    const { draw } = show([DatePicker], '<ww-date-picker [value]="value" [disabled]="closed" />', { value: DAY, closed: (date: Date) => date.getDate() === 10 })
    expect(trigger().disabled).toBe(false)
    trigger().click()
    draw()
    expect([day("2026-12-10").disabled, day("2026-12-11").disabled]).toEqual([true, false])
  })
})

describe("TimePicker", () => {
  const options = (part: string) => all<HTMLButtonElement>(document, `[data-slot="${part}"] [role="option"]`)
  test("picking an hour then a minute commits and closes", async () => {
    const { host, state, draw } = show([TimePicker], '<ww-time-picker name="start" minuteStep="15" [(value)]="value" />', { value: undefined as string | undefined })
    const trigger = $<HTMLButtonElement>(host, slot("time-picker-trigger"))
    trigger.click()
    draw()
    await vi.waitFor(() => expect(document.activeElement).toBe(options("hour")[0]))
    expect(options("hour").filter((b) => b.tabIndex === 0)).toEqual([options("hour")[0]])
    expect(options("minute").filter((b) => b.tabIndex === 0)).toEqual([options("minute")[0]])
    key(options("hour")[0], "ArrowDown")
    draw()
    expect(document.activeElement).toBe(options("hour")[1])
    expect(options("hour")[1].tabIndex).toBe(0)
    key(options("hour")[1], "ArrowRight")
    draw()
    expect(document.activeElement).toBe(options("minute")[0])
    key(options("minute")[0], "ArrowLeft")
    draw()
    expect(document.activeElement).toBe(options("hour")[1])
    expect(options("minute")).toHaveLength(4)
    options("hour")[14].click()
    draw()
    expect(state.value).toBeUndefined()
    options("minute")[3].click()
    draw()
    expect(state.value).toBe("14:45")
    expect(trigger.textContent!.trim()).toBe("14:45")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect($<HTMLInputElement>(host, 'input[name="start"]').value).toBe("14:45")
  })
  test("a wrong minute step throws", () => {
    expect(() => show([TimePicker], '<ww-time-picker minuteStep="7" />')).toThrow(RangeError)
  })
})

describe("ColorPicker", () => {
  const inline = (attrs = "") => show([ColorPicker], `<ww-color-picker variant="inline" aria-label="Fill" [(value)]="value" (valueCommit)="commits.push($event)" ${attrs} />`, { value: "#ff0000" as string | undefined, commits: [] as string[], swatches: ["#e11d48", "#2563EB"] })
  const thumbs = (host: HTMLElement) => all(host, '[role="slider"]')

  test("arrow keys move the area and the hue, and each step commits", () => {
    const { host, state, draw } = inline()
    const [area, hue] = thumbs(host)
    key(area, "ArrowDown")
    draw()
    expect([state.value, state.commits]).toEqual(["#fc0000", ["#fc0000"]])
    expect(area.getAttribute("aria-valuetext")).toBe("#fc0000, brightness 99%")
    key(hue, "End")
    draw()
    expect(hue.getAttribute("aria-valuenow")).toBe("359")
  })

  test("a drag reports each color and commits the last one; the hue survives gray", () => {
    const { host, state, draw } = inline('name="fill"')
    const area = $(host, slot("color-picker-area"))
    sized(area, 100, 100)
    key(thumbs(host)[1], "PageUp")
    state.commits.length = 0
    pointer(area, "pointerdown", { clientX: 50, clientY: 0 })
    pointer(area, "pointermove", { clientX: 0, clientY: 0 })
    draw()
    const field = $<HTMLInputElement>(host, 'input[name="fill"]')
    expect([state.value, state.commits]).toEqual(["#ffffff", []])
    expect(field.value).not.toBe("#ffffff")
    expect(thumbs(host)[1].getAttribute("aria-valuenow")).toBe("10")
    pointer(area, "pointerup")
    draw()
    expect([state.commits, field.value]).toEqual([["#ffffff"], "#ffffff"])
    pointer(area, "pointermove", { clientX: 100, clientY: 0 })
    expect(state.value).toBe("#ffffff")
  })

  test("a typed hex applies on Enter or on leaving the field, a bad one shows the error", () => {
    const { host, state, draw } = inline('hexError="Not a color"')
    const field = $<HTMLInputElement>(host, `${slot("color-picker-hex")} input`)
    type(field, "zz")
    draw()
    expect($(host, '[role="alert"]').textContent).toBe("Not a color")
    expect(field.getAttribute("aria-invalid")).toBe("true")
    type(field, "#0f0")
    draw()
    key(field, "Enter")
    draw()
    expect([state.commits, field.value]).toEqual([["#00ff00"], "#00ff00"])
    type(field, "00f")
    field.dispatchEvent(new FocusEvent("blur"))
    draw()
    expect([state.value, field.value]).toEqual(["#0000ff", "#0000ff"])
  })

  test("a preset picks its color, and a color the app sets is shown and submitted", () => {
    const { host, state, fixture, draw } = inline('[swatches]="swatches" name="fill"')
    $(host, '[aria-label="#2563EB"]').click()
    draw()
    expect(state.value).toBe("#2563eb")
    expect($(host, '[aria-label="#2563EB"]').getAttribute("aria-pressed")).toBe("true")
    change(fixture, { value: "#ABC" })
    expect(thumbs(host)[0].getAttribute("aria-valuetext")).toContain("#aabbcc")
    expect($<HTMLInputElement>(host, 'input[name="fill"]').value).toBe("#aabbcc")
    expect(state.value).toBe("#ABC")
  })

  test("in its panel: focus goes to the area, the first Escape takes back typed text, the next one closes", async () => {
    const { host, draw } = show([ColorPicker], '<ww-color-picker aria-label="Fill" value="#112233"><p id="reset">Reset</p></ww-color-picker>')
    const trigger = $<HTMLButtonElement>(host, slot("color-picker-trigger"))
    expect(trigger.getAttribute("aria-label")).toBe("Fill, #112233")
    expect(document.getElementById("reset")).toBeNull()
    trigger.click()
    draw()
    await wait(5)
    expect(document.activeElement).toBe($(document, slot("color-picker-area-thumb")))
    expect(document.getElementById("reset")!.closest(slot("color-picker-content"))).not.toBeNull()
    const field = $<HTMLInputElement>(document, `${slot("color-picker-hex")} input`)
    type(field, "zz")
    draw()
    key(field, "Escape")
    draw()
    expect(field.value).toBe("#112233")
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    key(field, "Escape")
    draw()
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
  })
})
