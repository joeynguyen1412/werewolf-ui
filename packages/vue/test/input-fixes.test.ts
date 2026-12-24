import { mount } from "@vue/test-utils"
import { expect, test } from "vitest"
import { h, type Component, type VNode } from "vue"

import { ColorPicker } from "@/registry/werewolf/vue/ui/color-picker"
import { List, ListItem } from "@/registry/werewolf/vue/ui/list"
import { OtpInput } from "@/registry/werewolf/vue/ui/otp-input"
import { Tokenizer } from "@/registry/werewolf/vue/ui/tokenizer"

async function show(node: VNode) {
  const wrapper = mount(() => node, { attachTo: document.body })
  await wrapper.vm.$nextTick()
  return { host: wrapper.element.parentElement as HTMLElement, destroy: () => wrapper.unmount() }
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))
const fire = async (target: Element, type: string, init: object = {}) => {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), init)
  target.dispatchEvent(event)
  await wait()
  return event
}

test("OtpInput keeps the last digit of a code pasted with a separator", async () => {
  const changes: string[] = []
  const { host, destroy } = await show(h(OtpInput as Component, { "aria-label": "Code", "onUpdate:value": (value: string) => void changes.push(value) }))
  const input = host.querySelector("input")!
  await fire(input, "paste", { clipboardData: { getData: () => "123-456" } })
  expect(input.value).toBe("123456")
  expect(changes).toEqual(["123456"])
  // A selected part is what the paste replaces.
  input.setSelectionRange(0, 3)
  await fire(input, "paste", { clipboardData: { getData: () => "9 8 7 6" } })
  expect(input.value).toBe("987456")
  // Text that needs no cleaning is left to the browser.
  expect((await fire(input, "paste", { clipboardData: { getData: () => "123456" } })).defaultPrevented).toBe(false)
  destroy()
})

test("an inline ColorPicker that is disabled can't be reached or changed", async () => {
  const changes: string[] = []
  const { host, destroy } = await show(
    h(ColorPicker, { ariaLabel: "Accent", variant: "inline", disabled: true, defaultValue: "#7c5cff", swatches: ["#ff0000"], "onUpdate:value": (value?: string) => void changes.push(value ?? "") }),
  )
  const thumbs = [...host.querySelectorAll('[role="slider"]')]
  expect(thumbs.length).toBe(2)
  for (const thumb of thumbs) {
    expect(thumb.getAttribute("tabindex")).toBeNull()
    expect(thumb.getAttribute("aria-disabled")).toBe("true")
    await fire(thumb, "keydown", { key: "ArrowLeft" })
    const track = thumb.parentElement!
    track.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }) as DOMRect
    await fire(track, "pointerdown", { button: 0, pointerId: 1, clientX: 10, clientY: 10 })
    await fire(track, "pointerup", { button: 0, pointerId: 1 })
  }
  const field = host.querySelector<HTMLInputElement>('[data-slot="color-picker-hex"] input')!
  expect([field.readOnly, field.tabIndex, field.getAttribute("aria-disabled")]).toEqual([true, -1, "true"])
  expect(host.querySelector<HTMLButtonElement>('[data-slot="color-picker-swatches"] button')!.disabled).toBe(true)
  expect(changes).toEqual([])
  destroy()
})

test("a List row takes the first tap after a touch swipe", async () => {
  let pressed = 0
  const { host, destroy } = await show(
    h(List, { label: "Mail" }, () => h(ListItem as Component, { title: "Hello", onPress: () => void pressed++, trailingActions: [{ label: "Delete", onPress: () => {} }] })),
  )
  const row = host.querySelector<HTMLElement>('[data-slot="list-swipe-foreground"]')!
  const point = (type: string, clientX: number) => fire(row, type, { button: 0, isPrimary: true, pointerId: 1, clientX, clientY: 0 })
  // A short swipe snaps back, and on touch the browser sends no click after it.
  await point("pointerdown", 200)
  await point("pointermove", 185)
  await point("pointerup", 185)
  await point("pointerdown", 200)
  await point("pointerup", 200)
  await fire(host.querySelector('[data-slot="list-item"]')!, "click")
  expect(pressed).toBe(1)
  destroy()
})

test("Tokenizer leaves the keys of a composition to the input method", async () => {
  const { host, destroy } = await show(h(Tokenizer as Component, { "aria-label": "Tags", defaultValue: ["one"] }))
  const input = host.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  const tokens = () => host.querySelectorAll('[data-slot="token"]').length
  // The text is still being composed, so the field's own state is empty and Backspace edits the composition.
  await fire(input, "keydown", { key: "Backspace", isComposing: true })
  await fire(input, "keydown", { key: "Backspace", keyCode: 229 })
  expect(tokens()).toBe(1)
  await fire(input, "keydown", { key: "Backspace" })
  expect(tokens()).toBe(0)
  destroy()
})
