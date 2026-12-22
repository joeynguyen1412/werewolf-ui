import { afterEach, describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"
import { vi as viLocale } from "date-fns/locale"

import * as RC from "@/registry/werewolf/ui/calendar"
import { dom, mountSvelte, reactHtml, sv, svelteHtml, ui } from "./helpers/parity"

const calendar = sv(ui("calendar", "Calendar"), "<Calendar {...p} />", "let p = $props()")

// Only the root carries a data-slot, so the whole tree is compared: every element, its classes and its attributes, in
// order. Inline styles, comments and the blank text between elements are left out.
function canonical(html: string): string {
  const walk = (node: Element): string => {
    const attrs = [...node.attributes]
      .filter((a) => a.name !== "style")
      .map((a) => (a.name === "class" ? `class="${[...node.classList].sort().join(" ")}"` : `${a.name}="${a.value}"`))
      .sort()
    const children = [...node.childNodes]
      .map((child) => (child.nodeType === 1 ? walk(child as Element) : child.nodeType === 3 ? child.textContent!.trim() : ""))
      .filter(Boolean)
    return `<${node.tagName.toLowerCase()} ${attrs.join(" ")}>${children.join("")}</${node.tagName.toLowerCase()}>`
  }
  return [...dom(html).children].map(walk).join("\n")
}

async function expectSame(react: React.ReactElement, props: Record<string, unknown>) {
  const a = canonical(reactHtml(react))
  const b = canonical(await svelteHtml(calendar, props))
  expect(b.split("><").join(">\n<")).toBe(a.split("><").join(">\n<"))
}

const DAY = new Date(2026, 11, 9)

afterEach(() => {
  document.body.innerHTML = ""
})

describe("Calendar markup", () => {
  test("single, dropdown caption, minDate", async () => {
    await expectSame(<RC.Calendar defaultValue={DAY} minDate={new Date(2026, 11, 3)} />, { defaultValue: DAY, minDate: new Date(2026, 11, 3) })
  })
  test("range, two months, label caption, disabled matcher", async () => {
    const value = { from: DAY, to: new Date(2026, 11, 12) }
    const disabled = (d: Date) => d.getDate() === 20
    await expectSame(<RC.Calendar mode="range" captionLayout="label" numberOfMonths={2} defaultValue={value} disabled={disabled} />, {
      mode: "range",
      captionLayout: "label",
      numberOfMonths: 2,
      defaultValue: value,
      disabled,
    })
  })
  test("range start without an end, Monday first, maxDate", async () => {
    const value = { from: DAY }
    await expectSame(<RC.Calendar mode="range" defaultValue={value} weekStartsOn={1} maxDate={new Date(2027, 0, 15)} rangeStartLabel="bắt đầu" />, {
      mode: "range",
      defaultValue: value,
      weekStartsOn: 1,
      maxDate: new Date(2027, 0, 15),
      rangeStartLabel: "bắt đầu",
    })
  })
  for (const captionLayout of ["dropdown-months", "dropdown-years"] as const)
    test(captionLayout, async () => {
      await expectSame(<RC.Calendar captionLayout={captionLayout} defaultValue={DAY} />, { captionLayout, defaultValue: DAY })
    })
  test("another locale, all days disabled", async () => {
    await expectSame(<RC.Calendar locale={viLocale} disabled defaultValue={DAY} />, { locale: viLocale, disabled: true, defaultValue: DAY })
  })
})

describe("Calendar behavior", () => {
  const button = (day: string) => document.querySelector<HTMLButtonElement>(`td[data-day="${day}"]:not([data-outside]) button`)!
  const target = () => document.body.appendChild(document.createElement("div"))
  test("a click picks a day, a second click unpicks it", async () => {
    const changes: unknown[] = []
    const { destroy } = await mountSvelte(calendar, { defaultValue: DAY, onValueChange: (v: unknown) => changes.push(v) }, target())
    button("2026-12-15").click()
    flushSync()
    expect(changes.at(-1)).toEqual(new Date(2026, 11, 15))
    button("2026-12-15").click()
    flushSync()
    expect(changes.length).toBe(2)
    expect(changes.at(-1)).toBeUndefined()
    destroy()
  })
  test("range: start, end in date order, then a new start", async () => {
    const changes: unknown[] = []
    const { destroy } = await mountSvelte(calendar, { mode: "range", defaultValue: { from: DAY }, onValueChange: (v: unknown) => changes.push(v) }, target())
    button("2026-12-04").click()
    flushSync()
    expect(changes.at(-1)).toEqual({ from: new Date(2026, 11, 4), to: DAY })
    expect(button("2026-12-04").getAttribute("aria-label")).toBe("Friday, December 4th, 2026, selected, start of range")
    button("2026-12-20").click()
    flushSync()
    expect(changes.at(-1)).toEqual({ from: new Date(2026, 11, 20), to: undefined })
    destroy()
  })
  test("a parent that sets value to undefined clears the pick", async () => {
    const { destroy } = await mountSvelte(
      sv(ui("calendar", "Calendar"), `<Calendar bind:value /><button id="clear" onclick={() => (value = undefined)}>clear</button>`, "let value = $state<Date | undefined>(new Date(2026, 11, 9))"),
      {},
      target(),
    )
    expect(document.querySelectorAll('td[data-selected]').length).toBe(1)
    button("2026-12-15").click()
    flushSync()
    expect(document.querySelector('td[data-selected]')!.getAttribute("data-day")).toBe("2026-12-15")
    document.querySelector<HTMLButtonElement>("#clear")!.click()
    flushSync()
    expect(document.querySelectorAll('td[data-selected]').length).toBe(0)
    destroy()
  })
  test("arrow keys move focus and page to the next month", async () => {
    const { destroy } = await mountSvelte(calendar, { defaultValue: new Date(2026, 11, 30), autoFocus: true }, target())
    await tick()
    expect(document.activeElement).toBe(button("2026-12-30"))
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    flushSync()
    await tick()
    await tick()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("January 2027")
    expect(document.activeElement).toBe(button("2027-01-06"))
    destroy()
  })
  test("the previous button stops at minDate's month", async () => {
    const { destroy } = await mountSvelte(calendar, { defaultValue: DAY, minDate: new Date(2026, 10, 2) }, target())
    const previousButton = document.querySelector<HTMLButtonElement>('[aria-label="Go to the Previous Month"]')!
    previousButton.click()
    flushSync()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("November 2026")
    expect(previousButton.getAttribute("aria-disabled")).toBe("true")
    destroy()
  })
  test("the month select moves the grid", async () => {
    const { destroy } = await mountSvelte(calendar, { defaultValue: DAY }, target())
    const select = document.querySelector<HTMLSelectElement>('select[aria-label="Choose the Month"]')!
    select.value = "3"
    select.dispatchEvent(new Event("change", { bubbles: true }))
    flushSync()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("April 2026")
    destroy()
  })
})
