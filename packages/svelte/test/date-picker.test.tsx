import { afterEach, describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import * as RD from "@/registry/werewolf/ui/date-picker"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const IGNORE = /^(?:aria-controls|aria-haspopup|aria-expanded|data-state)$/
const DAY = new Date(2026, 11, 9)
const picker = sv(ui("date-picker", "DatePicker"), "<DatePicker {...p} />", "let p = $props()")

afterEach(() => {
  document.body.innerHTML = ""
})

describe("DatePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`empty, ${size}`, async () => {
      await expectParity(<RD.DatePicker size={size} />, picker, { props: { size }, ignore: IGNORE })
    })
  test("a picked date, labelled and described", async () => {
    const props = { defaultValue: DAY, "aria-label": "Due date", "aria-describedby": "hint" }
    // The trigger points at its value span, which has no data-slot.
    await expectParity(<RD.DatePicker {...props} />, picker, { props, ignore: new RegExp(`${IGNORE.source}|^aria-describedby$`) })
  })
  test("a range, disabled", async () => {
    const value = { from: DAY, to: new Date(2026, 11, 14) }
    await expectParity(<RD.DatePicker mode="range" defaultValue={value} disabled placeholder="Dates" />, picker, { props: { mode: "range", defaultValue: value, disabled: true, placeholder: "Dates" }, ignore: IGNORE })
  })
})

describe("DatePicker behavior", () => {
  const trigger = () => document.querySelector<HTMLButtonElement>('[data-slot="date-picker-trigger"]')!
  const day = (iso: string) => document.querySelector<HTMLButtonElement>(`td[data-day="${iso}"]:not([data-outside]) button`)!
  const target = () => document.body.appendChild(document.createElement("div"))
  test("a picked date closes the popover and shows in the trigger", async () => {
    const changes: unknown[] = []
    const { destroy } = await mountSvelte(picker, { defaultValue: DAY, onValueChange: (v: unknown) => changes.push(v) }, target())
    trigger().click()
    await vi.waitFor(() => expect(document.activeElement).toBe(day("2026-12-09")))
    day("2026-12-15").click()
    flushSync()
    expect(changes.at(-1)).toEqual(new Date(2026, 11, 15))
    expect(trigger().textContent?.trim()).toBe("December 15th, 2026")
    await vi.waitFor(() => expect(document.querySelector('[data-slot="calendar"]')).toBeNull())
    destroy()
  })
  test("a range reaches the app once it is complete", async () => {
    const changes: unknown[] = []
    const { destroy } = await mountSvelte(picker, { mode: "range", defaultValue: { from: DAY, to: DAY }, onValueChange: (v: unknown) => changes.push(v) }, target())
    trigger().click()
    await vi.waitFor(() => expect(day("2026-12-03")).not.toBeNull())
    day("2026-12-03").click()
    flushSync()
    expect(changes).toEqual([])
    day("2026-12-05").click()
    flushSync()
    expect(changes.at(-1)).toEqual({ from: new Date(2026, 11, 3), to: new Date(2026, 11, 5) })
    expect(trigger().textContent?.trim()).toBe("Dec 3, 2026 \u2013 Dec 5, 2026")
    destroy()
  })
})
