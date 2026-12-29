import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import { TimePicker as RTimePicker } from "@/registry/werewolf/ui/time-picker"
import { expectParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

const IGNORE = /^(?:aria-controls|aria-expanded|aria-haspopup|data-state)$/
const picker = sv(ui("time-picker", "TimePicker"), "<TimePicker {...p} />", "let p = $props()")

describe("TimePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`placeholder, ${size}`, async () => {
      await expectParity(<RTimePicker size={size} />, picker, { props: { size }, ignore: IGNORE })
    })

  test("a time, labelled, with a form name", async () => {
    const props = { defaultValue: "09:30", "aria-label": "Start", "aria-describedby": "hint", name: "start" }
    // The trigger points at its value span, which has no data-slot, so the pointer is checked below.
    await expectParity(<RTimePicker {...props} />, picker, { props, ignore: /^(?:aria-controls|aria-expanded|aria-haspopup|data-state|aria-describedby)$/ })
    const { host, destroy } = await mountSvelte(picker, props)
    const trigger = host.querySelector('[data-slot="time-picker-trigger"]')!
    expect(trigger.getAttribute("aria-describedby")).toBe(`${trigger.querySelector("span")!.id} hint`)
    destroy()
  })

  test("disabled", async () => {
    await expectParity(<RTimePicker disabled placeholder="Giờ" />, picker, { props: { disabled: true, placeholder: "Giờ" }, ignore: IGNORE })
  })

  test("a wrong minute step throws", async () => {
    await expect(svelteHtml(picker, { minuteStep: 7 })).rejects.toThrow(RangeError)
  })

  test("picking an hour then a minute commits and closes", async () => {
    const changes: string[] = []
    const { host, destroy } = await mountSvelte(picker, { minuteStep: 15, onValueChange: (v: string) => changes.push(v) }, document.body.appendChild(document.createElement("div")))
    host.querySelector<HTMLButtonElement>('[data-slot="time-picker-trigger"]')!.click()
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="minute"]'); i++) await new Promise((r) => setTimeout(r, 10))
    await tick()
    await new Promise((r) => setTimeout(r, 20))
    expect(document.activeElement?.textContent?.trim()).toBe("00")
    const hours = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="hour"] [role="option"]')]
    const minutes = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="minute"] [role="option"]')]
    expect(minutes).toHaveLength(4)
    expect(hours.filter((b) => b.tabIndex === 0)).toEqual([hours[0]])
    expect(minutes.filter((b) => b.tabIndex === 0)).toEqual([minutes[0]])
    hours[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }))
    flushSync()
    expect(document.activeElement).toBe(minutes[0])
    minutes[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    flushSync()
    expect(document.activeElement).toBe(minutes[1])
    expect(minutes[1].tabIndex).toBe(0)
    minutes[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }))
    flushSync()
    expect(document.activeElement).toBe(hours[0])
    hours[14].click()
    flushSync()
    expect(changes).toEqual([])
    minutes[3].click()
    flushSync()
    expect(changes).toEqual(["14:45"])
    expect(host.querySelector('[data-slot="time-picker-trigger"]')!.textContent!.trim()).toBe("14:45")
    destroy()
  })

  test("time-picker.wrap: ArrowUp at 00 and ArrowDown at 23 or 55 clamp without wrapping or carrying", async () => {
    const { host, destroy } = await mountSvelte(picker, {}, document.body.appendChild(document.createElement("div")))
    host.querySelector<HTMLButtonElement>('[data-slot="time-picker-trigger"]')!.click()
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="minute"]'); i++) await new Promise((r) => setTimeout(r, 10))
    await tick()
    await new Promise((r) => setTimeout(r, 20))
    const hours = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="hour"] [role="option"]')]
    const minutes = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="minute"] [role="option"]')]
    expect(hours[0].textContent!.trim()).toBe("00")
    expect(hours[23].textContent!.trim()).toBe("23")
    expect(minutes[0].textContent!.trim()).toBe("00")
    expect(minutes[11].textContent!.trim()).toBe("55")

    const press = (el: HTMLElement, key: string) => el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
    hours[0].focus()
    press(hours[0], "ArrowUp")
    expect(document.activeElement).toBe(hours[0])
    press(hours[0], "End")
    expect(document.activeElement).toBe(hours[23])
    press(hours[23], "ArrowDown")
    expect(document.activeElement).toBe(hours[23])

    minutes[0].focus()
    press(minutes[0], "ArrowUp")
    expect(document.activeElement).toBe(minutes[0])
    press(minutes[0], "End")
    expect(document.activeElement).toBe(minutes[11])
    press(minutes[11], "ArrowDown")
    expect(document.activeElement).toBe(minutes[11])
    destroy()
  })
})
