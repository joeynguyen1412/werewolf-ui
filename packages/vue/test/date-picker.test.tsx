import { afterEach, describe, expect, test, vi } from "vitest"
import { nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"

import * as RD from "@/registry/werewolf/ui/date-picker"
import * as VD from "@/registry/werewolf/vue/ui/date-picker"
import { expectParity } from "./helpers/parity"

const IGNORE = /^(?:aria-controls|aria-haspopup|aria-expanded|data-state)$/
const DAY = new Date(2026, 11, 9)

afterEach(() => {
  document.body.innerHTML = ""
})

describe("DatePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`empty, ${size}`, async () => {
      await expectParity(<RD.DatePicker size={size} />, VD.DatePicker, { size }, {}, { ignore: IGNORE })
    })
  test("a picked date, labelled and described", async () => {
    await expectParity(
      <RD.DatePicker defaultValue={DAY} aria-label="Due date" aria-describedby="hint" />,
      VD.DatePicker,
      { defaultValue: DAY, ariaLabel: "Due date", ariaDescribedby: "hint" },
      {},
      { ignore: IGNORE },
    )
  })
  test("a range, disabled", async () => {
    const value = { from: DAY, to: new Date(2026, 11, 14) }
    await expectParity(<RD.DatePicker mode="range" defaultValue={value} disabled placeholder="Dates" />, VD.DatePicker, { mode: "range", defaultValue: value, disabled: true, placeholder: "Dates" }, {}, { ignore: IGNORE })
  })
})

describe("DatePicker behavior", () => {
  const trigger = () => document.querySelector<HTMLButtonElement>('[data-slot="date-picker-trigger"]')!
  const day = (iso: string) => document.querySelector<HTMLButtonElement>(`td[data-day="${iso}"]:not([data-outside]) button`)!
  test("a picked date closes the popover and shows in the trigger", async () => {
    const wrapper = mount(VD.DatePicker, { props: { defaultValue: DAY }, attachTo: document.body })
    trigger().click()
    // The popover content mounts on a later tick on some Node versions.
    await vi.waitFor(() => expect(document.activeElement).toBe(day("2026-12-09")))
    day("2026-12-15").click()
    await flushPromises()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([new Date(2026, 11, 15)])
    expect(trigger().textContent?.trim()).toBe("December 15th, 2026")
    await vi.waitFor(() => expect(document.querySelector('[data-slot="calendar"]')).toBeNull())
    wrapper.unmount()
  })
  test("a range reaches the app once it is complete", async () => {
    const wrapper = mount(VD.DatePicker, { props: { mode: "range", defaultValue: { from: DAY, to: DAY } }, attachTo: document.body })
    trigger().click()
    await vi.waitFor(() => expect(day("2026-12-03")).not.toBeNull())
    day("2026-12-03").click()
    await nextTick()
    expect(wrapper.emitted("update:value")).toBeUndefined()
    day("2026-12-05").click()
    await flushPromises()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([{ from: new Date(2026, 11, 3), to: new Date(2026, 11, 5) }])
    expect(trigger().textContent?.trim()).toBe("Dec 3, 2026 \u2013 Dec 5, 2026")
    wrapper.unmount()
  })
})
