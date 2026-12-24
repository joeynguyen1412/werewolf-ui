import { expect, test } from "vitest"
import { flushSync } from "svelte"

import { mountSvelte as show, sv, ui } from "./helpers/parity"

const wait = () => new Promise((resolve) => setTimeout(resolve, 10))
const fire = async (target: Element, type: string, init: object = {}) => {
  const event = Object.assign(new Event(type, { bubbles: true, cancelable: true }), init)
  target.dispatchEvent(event)
  flushSync()
  await wait()
  return event
}

test("OtpInput keeps the last digit of a code pasted with a separator", async () => {
  const changes: string[] = []
  const { host, destroy } = await show(sv(ui("otp-input", "OtpInput"), `<OtpInput aria-label="Code" onValueChange={p.change} />`, "let p = $props()"), { change: (value: string) => changes.push(value) })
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
    sv(ui("color-picker", "ColorPicker"), `<ColorPicker aria-label="Accent" variant="inline" disabled defaultValue="#7c5cff" swatches={["#ff0000"]} onValueChange={p.change} />`, "let p = $props()"),
    { change: (value: string) => changes.push(value) },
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
    sv(ui("list", "List", "ListItem"), `<List label="Mail"><ListItem title="Hello" onPress={p.press} trailingActions={[{ label: "Delete", onPress: () => {} }]} /></List>`, "let p = $props()"),
    { press: () => void pressed++ },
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

test("Tokenizer leaves an Enter that ends a composition to the input method", async () => {
  const { host, destroy } = await show(sv(ui("tokenizer", "Tokenizer"), `<Tokenizer aria-label="Tags" />`))
  const input = host.querySelector<HTMLInputElement>('[data-slot="tokenizer-input"]')!
  input.value = "việt"
  await fire(input, "input")
  const tokens = () => host.querySelectorAll('[data-slot="token"]').length
  await fire(input, "keydown", { key: "Enter", isComposing: true })
  await fire(input, "keydown", { key: "Enter", keyCode: 229 })
  expect(tokens()).toBe(0)
  await fire(input, "keydown", { key: "Enter" })
  expect(tokens()).toBe(1)
  destroy()
})
