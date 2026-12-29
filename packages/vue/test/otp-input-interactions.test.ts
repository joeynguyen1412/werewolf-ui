import { afterEach, describe, expect, test, vi } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { OtpInput } from "@/registry/werewolf/vue/ui/otp-input"

function pasteText(input: HTMLInputElement, text: string) {
  const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, "clipboardData", {
    value: { getData: (type: string) => (type === "text" || type === "text/plain" ? text : "") },
  })
  input.dispatchEvent(event)
  return event
}

describe("OtpInput interactions (Vue)", () => {
  let wrapper: VueWrapper | undefined

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.innerHTML = ""
  })

  const input = () => document.querySelector<HTMLInputElement>('input[data-slot="otp-input-input"]')!
  const slots = () => [...document.querySelectorAll<HTMLElement>('[data-slot="otp-input-slot"]')]
  const slotText = () => slots().map((s) => s.textContent)
  const typeText = async (val: string) => {
    input().value = val
    input().dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()
  }

  test("[pin-input.paste] formatted and unformatted paste from start, middle, and selection preserves preceding slots and stops at capacity", async () => {
    wrapper = mount(OtpInput, { props: { length: 6 }, attachTo: document.body })
    pasteText(input(), "12-34-56")
    await nextTick()
    expect(slotText()).toEqual(["1", "2", "3", "4", "5", "6"])
    expect(wrapper.emitted("update:value")).toEqual([["123456"]])
    expect(wrapper.emitted("complete")).toEqual([["123456"]])

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { length: 6 }, attachTo: document.body })
    const cleanPaste = pasteText(input(), "987654321")
    expect(cleanPaste.defaultPrevented).toBe(false)
    await typeText("987654321")
    expect(input().value).toBe("987654")
    expect(slotText()).toEqual(["9", "8", "7", "6", "5", "4"])

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { length: 6, defaultValue: "1234" }, attachTo: document.body })
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "9-8-7-6")
    await nextTick()
    expect(input().value).toBe("129834")

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { variant: "split", pattern: "alphanumeric", defaultValue: "ab" }, attachTo: document.body })
    input().focus()
    input().setSelectionRange(2, 2)
    pasteText(input(), "12-cd-34-ef-56")
    await nextTick()
    expect(input().value).toBe("ab12cd34")

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "1234" }, attachTo: document.body })
    input().focus()
    input().setSelectionRange(1, 3)
    pasteText(input(), "abc-!")
    await nextTick()
    expect(input().value).toBe("1234")
  })

  test("[pin-input.paste] readOnly field ignores paste", async () => {
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "12" }, attrs: { readonly: true }, attachTo: document.body })
    pasteText(input(), "3456")
    await nextTick()
    expect(input().value).toBe("12")
    expect(wrapper.emitted("update:value")).toBeUndefined()
  })

  test("[pin-input.edit] repeated characters and overflow capping keep one character per slot", async () => {
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "123456" }, attachTo: document.body })
    expect(input().value).toBe("1234")

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { length: 4 }, attachTo: document.body })
    await typeText("1")
    await typeText("11")
    await typeText("111")
    await typeText("1111")
    await typeText("11119")
    expect(wrapper.emitted("update:value")).toEqual([["1"], ["11"], ["111"], ["1111"]])
    expect(input().value).toBe("1111")
  })

  test("[pin-input.filter] invalid characters in numeric and alphanumeric modes neither advance nor complete", async () => {
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "123" }, attachTo: document.body })
    input().focus()
    await nextTick()
    await typeText("123x")
    await typeText("123-")
    expect(wrapper.emitted("update:value")).toBeUndefined()
    expect(wrapper.emitted("complete")).toBeUndefined()
    expect(input().value).toBe("123")
    expect(slots()[3].hasAttribute("data-active")).toBe(true)

    wrapper.unmount()
    wrapper = mount(OtpInput, { props: { length: 4, pattern: "alphanumeric", defaultValue: "a1B" }, attachTo: document.body })
    await typeText("a1B-")
    expect(wrapper.emitted("complete")).toBeUndefined()
    await typeText("a1B2")
    expect(wrapper.emitted("complete")).toEqual([["a1B2"]])
  })

  test("[pin-input.remove] backspace and middle deletion compact without holes or underflow", async () => {
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "1234" }, attachTo: document.body })
    await typeText("134")
    expect(slotText()).toEqual(["1", "3", "4", ""])
    await typeText("")
    await typeText("")
    expect(slotText()).toEqual(["", "", "", ""])
  })

  test("[pin-input.sync] controlled updates, reset, and rejection keep DOM value and slots aligned", async () => {
    const val = ref("12")
    const reject = ref(true)
    const calls: string[] = []
    const completes: string[] = []
    const Host = defineComponent(() => () =>
      h(OtpInput, {
        length: 4,
        value: val.value,
        "onUpdate:value": (next: string) => {
          calls.push(next)
          if (!reject.value) val.value = next
        },
        onComplete: (code: string) => completes.push(code),
      }),
    )
    wrapper = mount(Host, { attachTo: document.body })
    await typeText("123")
    await nextTick()
    expect(calls).toEqual(["123"])
    expect(input().value).toBe("12")
    expect(slotText()).toEqual(["1", "2", "", ""])
    expect(completes).toEqual([])

    reject.value = false
    val.value = ""
    await nextTick()
    expect(input().value).toBe("")
    await typeText("9")
    expect(input().value).toBe("9")
  })

  test("[pin-input.edit] [pin-input.paste] onComplete is idempotent across mount, rerenders, overflow, and invalid input", async () => {
    const completes: string[] = []
    const tick = ref(0)
    const Host = defineComponent(() => () =>
      h(OtpInput, {
        length: 4,
        defaultValue: "123",
        "data-tick": tick.value,
        onComplete: (code: string) => completes.push(code),
      }),
    )
    wrapper = mount(Host, { attachTo: document.body })
    input().setSelectionRange(0, 3)
    pasteText(input(), "12-34-56")
    await nextTick()
    expect(completes).toEqual(["1234"])

    tick.value = 1
    await nextTick()
    await typeText("1234x")
    await typeText("12345")
    pasteText(input(), "99-99")
    await nextTick()
    expect(completes).toEqual(["1234"])

    await typeText("123")
    await typeText("1234")
    expect(completes).toEqual(["1234", "1234"])

    wrapper.unmount()
    const onMountComplete = vi.fn()
    wrapper = mount(OtpInput, { props: { length: 4, defaultValue: "7777", onComplete: onMountComplete }, attachTo: document.body })
    await nextTick()
    expect(onMountComplete).not.toHaveBeenCalled()
  })
})
