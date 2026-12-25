import { describe, expect, test } from "vitest"
import { vi as viLocale } from "date-fns/locale"

import * as RC from "@/registry/werewolf/ui/calendar"
import { angularOf } from "./helpers/from-react"
import { angularHtml, dom, reactHtml } from "./helpers/parity"

// Only the root carries a data-slot, so the whole tree is compared: every element, its classes and its attributes, in
// order. Inline styles, comments and the blank text between elements are left out, and so are the option that Angular
// selects with a property and the size an icon was given.
function canonical(html: string): string {
  const walk = (node: Element): string => {
    const attrs = [...node.attributes]
      .filter((a) => !/^(?:style|size|selected)$/.test(a.name))
      .map((a) => (a.name === "class" ? `class="${[...node.classList].sort().join(" ")}"` : `${a.name}="${a.value}"`))
      .sort()
    const children = [...node.childNodes]
      .map((child) => (child.nodeType === 1 ? walk(child as Element) : child.nodeType === 3 ? child.textContent!.trim() : ""))
      .filter(Boolean)
    return `<${node.tagName.toLowerCase()} ${attrs.join(" ")}>${children.join("")}</${node.tagName.toLowerCase()}>`
  }
  // React has no tag of its own here, and Angular's (display: contents) draws nothing.
  const roots = [...dom(html).children].flatMap((root) => (root.localName === "ww-calendar" ? [...root.children] : [root]))
  return roots.map(walk).join("\n")
}

async function expectSame(react: React.ReactElement) {
  const a = canonical(reactHtml(react))
  const b = canonical(await angularHtml(await angularOf(react)))
  expect(b.split("><").join(">\n<")).toBe(a.split("><").join(">\n<"))
}

const DAY = new Date(2026, 11, 9)

describe("Calendar markup", () => {
  test("single, dropdown caption, minDate", async () => {
    await expectSame(<RC.Calendar defaultValue={DAY} minDate={new Date(2026, 11, 3)} />)
  })
  test("range, two months, label caption, disabled matcher", async () => {
    const value = { from: DAY, to: new Date(2026, 11, 12) }
    const disabled = (d: Date) => d.getDate() === 20
    await expectSame(<RC.Calendar mode="range" captionLayout="label" numberOfMonths={2} defaultValue={value} disabled={disabled} />)
  })
  test("range start without an end, Monday first, maxDate", async () => {
    const value = { from: DAY }
    await expectSame(<RC.Calendar mode="range" defaultValue={value} weekStartsOn={1} maxDate={new Date(2027, 0, 15)} rangeStartLabel="bắt đầu" />)
  })
  for (const captionLayout of ["dropdown-months", "dropdown-years"] as const)
    test(captionLayout, async () => {
      await expectSame(<RC.Calendar captionLayout={captionLayout} defaultValue={DAY} />)
    })
  test("another locale, all days disabled", async () => {
    await expectSame(<RC.Calendar locale={viLocale} disabled defaultValue={DAY} />)
  })
})
