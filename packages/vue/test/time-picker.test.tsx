import { describe, expect, test } from "vitest"
import { mount } from "@vue/test-utils"

import { TimePicker as RTimePicker } from "@/registry/werewolf/ui/time-picker"
import { TimePicker as VTimePicker } from "@/registry/werewolf/vue/ui/time-picker"
import { expectParity } from "./helpers/parity"

const IGNORE = /^(?:aria-controls|aria-expanded|aria-haspopup|data-state)$/

describe("TimePicker", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`placeholder, ${size}`, async () => {
      await expectParity(<RTimePicker size={size} />, VTimePicker, { size }, {}, { ignore: IGNORE })
    })

  test("a time, labelled, with a form name", async () => {
    await expectParity(
      <RTimePicker defaultValue="09:30" aria-label="Start" aria-describedby="hint" name="start" />,
      VTimePicker,
      { defaultValue: "09:30", ariaLabel: "Start", ariaDescribedby: "hint", name: "start" },
      {},
      // The trigger points at its value span, which has no data-slot, so the pointer is checked below.
      { ignore: /^(?:aria-controls|aria-expanded|aria-haspopup|data-state|aria-describedby)$/ },
    )
    const wrapper = mount(VTimePicker, { props: { defaultValue: "09:30", ariaLabel: "Start", ariaDescribedby: "hint" } })
    const trigger = wrapper.find('[data-slot="time-picker-trigger"]')
    expect(trigger.attributes("aria-describedby")).toBe(`${trigger.find("span").attributes("id")} hint`)
  })

  test("disabled", async () => {
    await expectParity(<RTimePicker disabled placeholder="Giờ" />, VTimePicker, { disabled: true, placeholder: "Giờ" }, {}, { ignore: IGNORE })
  })

  test("a wrong minute step throws", () => {
    expect(() => mount(VTimePicker, { props: { minuteStep: 7 as 5 } })).toThrow(RangeError)
  })

  test("picking an hour then a minute commits and closes", async () => {
    const wrapper = mount(VTimePicker, { props: { minuteStep: 15 }, attachTo: document.body })
    await wrapper.find('[data-slot="time-picker-trigger"]').trigger("click")
    const wait = async () => {
      for (let i = 0; i < 50 && !document.querySelector('[data-slot="minute"]'); i++) await new Promise((r) => setTimeout(r, 10))
    }
    await wait()
    expect(document.activeElement?.textContent?.trim()).toBe("00")
    const hours = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="hour"] [role="option"]')]
    const minutes = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="minute"] [role="option"]')]
    expect(minutes).toHaveLength(4)
    expect(hours.filter((b) => b.tabIndex === 0)).toEqual([hours[0]])
    expect(minutes.filter((b) => b.tabIndex === 0)).toEqual([minutes[0]])
    hours[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(minutes[0])
    minutes[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(minutes[1])
    expect(minutes[1].tabIndex).toBe(0)
    minutes[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(document.activeElement).toBe(hours[0])
    hours[14].click()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted("update:value")).toBeUndefined()
    minutes[3].click()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted("update:value")).toEqual([["14:45"]])
    expect(wrapper.find('[data-slot="time-picker-trigger"]').text()).toBe("14:45")
    wrapper.unmount()
  })

  test("time-picker.wrap: ArrowUp at 00 and ArrowDown at 23 or 55 clamp without wrapping or carrying", async () => {
    const wrapper = mount(VTimePicker, { attachTo: document.body })
    await wrapper.find('[data-slot="time-picker-trigger"]').trigger("click")
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="minute"]'); i++) await new Promise((r) => setTimeout(r, 10))
    const hours = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="hour"] [role="option"]')]
    const minutes = [...document.querySelectorAll<HTMLButtonElement>('[data-slot="minute"] [role="option"]')]
    expect(hours[0].textContent?.trim()).toBe("00")
    expect(hours[23].textContent?.trim()).toBe("23")
    expect(minutes[0].textContent?.trim()).toBe("00")
    expect(minutes[11].textContent?.trim()).toBe("55")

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
    wrapper.unmount()
  })
})
