import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"
import { vi as viLocale } from "date-fns/locale"

import * as RC from "@/registry/werewolf/ui/calendar"
import * as VC from "@/registry/werewolf/vue/ui/calendar"
import { dom, reactHtml, vueHtml } from "./helpers/parity"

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
  const b = canonical(await vueHtml(VC.Calendar, props))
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
  test("a click picks a day, a second click unpicks it", async () => {
    const wrapper = mount(VC.Calendar, { props: { defaultValue: DAY }, attachTo: document.body })
    button("2026-12-15").click()
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([new Date(2026, 11, 15)])
    button("2026-12-15").click()
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([undefined])
    wrapper.unmount()
  })
  test("range: start, end in date order, then a new start", async () => {
    const wrapper = mount(VC.Calendar, { props: { mode: "range", defaultValue: { from: DAY } }, attachTo: document.body })
    button("2026-12-04").click()
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([{ from: new Date(2026, 11, 4), to: DAY }])
    expect(button("2026-12-04").getAttribute("aria-label")).toBe("Friday, December 4th, 2026, selected, start of range")
    button("2026-12-20").click()
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([{ from: new Date(2026, 11, 20), to: undefined }])
    wrapper.unmount()
  })
  test("arrow keys move focus and page to the next month", async () => {
    const wrapper = mount(VC.Calendar, { props: { defaultValue: new Date(2026, 11, 30), autoFocus: true }, attachTo: document.body })
    await nextTick()
    expect(document.activeElement).toBe(button("2026-12-30"))
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    await nextTick()
    await nextTick()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("January 2027")
    expect(document.activeElement).toBe(button("2027-01-06"))
    wrapper.unmount()
  })
  test("the previous button stops at minDate's month", async () => {
    const wrapper = mount(VC.Calendar, { props: { defaultValue: DAY, minDate: new Date(2026, 10, 2) }, attachTo: document.body })
    const previousButton = document.querySelector<HTMLButtonElement>('[aria-label="Go to the Previous Month"]')!
    previousButton.click()
    await nextTick()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("November 2026")
    expect(previousButton.getAttribute("aria-disabled")).toBe("true")
    wrapper.unmount()
  })
  test("the month select moves the grid", async () => {
    const wrapper = mount(VC.Calendar, { props: { defaultValue: DAY }, attachTo: document.body })
    const select = document.querySelector<HTMLSelectElement>('select[aria-label="Choose the Month"]')!
    select.value = "3"
    select.dispatchEvent(new Event("change"))
    await nextTick()
    expect(document.querySelector('[role="grid"]')!.getAttribute("aria-label")).toBe("April 2026")
    wrapper.unmount()
  })
})
