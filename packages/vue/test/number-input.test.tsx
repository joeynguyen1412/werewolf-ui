import { describe, expect, test, vi } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { mount } from "@vue/test-utils"

import { NumberInput as RNumberInput } from "@/registry/werewolf/ui/number-input"
import { NumberInput as VNumberInput } from "@/registry/werewolf/vue/ui/number-input"
import { expectParity } from "./helpers/parity"

describe("NumberInput", () => {
  test("unmount stops a repeating step button", async () => {
    const wrapper = mount(VNumberInput, { props: { defaultValue: 0 } })
    vi.useFakeTimers()
    try {
      await wrapper.get('button[aria-label="Increase"]').trigger("pointerdown")
      vi.advanceTimersByTime(450)
      expect(wrapper.emitted("update:value")).toEqual([[1]])
    } finally {
      wrapper.unmount()
      const pending = vi.getTimerCount()
      vi.useRealTimers()
      expect(pending).toBe(0)
    }
  })

  test("removing a focused field does not commit the typed text", async () => {
    const onValue = vi.fn()
    const shown = ref(true)
    const App = defineComponent({ setup: () => () => (shown.value ? h(VNumberInput, { value: 0, "onUpdate:value": onValue }) : null) })
    const wrapper = mount(App, { attachTo: document.body })
    const input = wrapper.get("input")
    input.element.focus()
    await input.setValue("5")
    // Chromium blurs a focused field as it takes it off the page, and jsdom does not.
    const remove = Node.prototype.removeChild
    const spy = vi.spyOn(Node.prototype, "removeChild").mockImplementation(function <T extends Node>(this: Node, child: T) {
      if (child.contains(input.element)) input.element.dispatchEvent(new FocusEvent("blur"))
      return remove.call(this, child) as T
    })
    try {
      shown.value = false
      await nextTick()
      expect(spy).toHaveBeenCalled()
      expect(onValue).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
      wrapper.unmount()
    }
  })

  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}, a value with buttons`, async () => {
      await expectParity(
        <RNumberInput size={size} defaultValue={1234.5} min={0} max={5000} step={0.5} locale="en-US" aria-label="Amount" />,
        VNumberInput,
        { size, defaultValue: 1234.5, min: 0, max: 5000, step: 0.5, locale: "en-US", "aria-label": "Amount" },
      )
    })

  test("leading and trailing text, scrub, a form name, at the minimum", async () => {
    await expectParity(
      <RNumberInput defaultValue={0} min={0} leadingText="$" trailingText="USD" scrub name="price" locale="en-US" />,
      VNumberInput,
      { defaultValue: 0, min: 0, leadingText: "$", trailingText: "USD", scrub: true, name: "price", locale: "en-US" },
    )
  })

  test("empty, disabled, read-only, invalid", async () => {
    await expectParity(<RNumberInput disabled locale="en-US" />, VNumberInput, { disabled: true, locale: "en-US" })
    await expectParity(<RNumberInput readOnly defaultValue={3} scrub locale="en-US" />, VNumberInput, { readOnly: true, defaultValue: 3, scrub: true, locale: "en-US" })
    await expectParity(<RNumberInput invalid showStepButtons={false} locale="vi-VN" defaultValue={1500.25} />, VNumberInput, { invalid: true, showStepButtons: false, locale: "vi-VN", defaultValue: 1500.25 })
  })

  test("max at or below min throws", () => {
    expect(() => mount(VNumberInput, { props: { min: 5, max: 5 } })).toThrow(RangeError)
  })

  test("typing, keys, Enter, blur clamps and rounds", async () => {
    const wrapper = mount(VNumberInput, { props: { min: 0, max: 100, step: 5, locale: "en-US" }, attachTo: document.body })
    const input = wrapper.find("input")
    await input.trigger("focus")
    await input.trigger("keydown", { key: "ArrowUp" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([0])
    await input.trigger("keydown", { key: "ArrowUp" })
    await input.trigger("keydown", { key: "PageUp" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([55])
    await input.trigger("keydown", { key: "End" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([100])
    await input.setValue("42")
    await input.trigger("keydown", { key: "Enter" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([40])
    await input.setValue("abc")
    await input.trigger("blur")
    expect(input.attributes("aria-invalid")).toBe("true")
    expect((input.element as HTMLInputElement).value).toBe("abc")
    await input.trigger("focus")
    await input.setValue("1000")
    await input.trigger("blur")
    await nextTick()
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([100])
    expect((input.element as HTMLInputElement).value).toBe("100")
    await input.trigger("focus")
    await input.setValue("")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  test("the step buttons", async () => {
    const wrapper = mount(VNumberInput, { props: { defaultValue: 9, max: 10, locale: "en-US" } })
    const [down, up] = wrapper.findAll("button")
    await up.trigger("click")
    expect(wrapper.emitted("update:value")).toEqual([[10]])
    expect(up.attributes("disabled")).toBeDefined()
    await down.trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([9])
  })
})
