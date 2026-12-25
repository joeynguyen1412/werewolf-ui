import { describe, expect, test, vi } from "vitest"
import { flushSync } from "svelte"

import { NumberInput as RNumberInput } from "@/registry/werewolf/ui/number-input"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = ui("number-input", "NumberInput")
const field = (attrs: string) => sv(imports, `<NumberInput ${attrs} />`)

function fire(element: Element, type: string, init: Record<string, unknown> = {}) {
  const event = type === "keydown" ? new KeyboardEvent(type, { bubbles: true, cancelable: true, ...init }) : new Event(type, { bubbles: true, cancelable: true })
  element.dispatchEvent(event)
  flushSync()
}
function type(input: HTMLInputElement, text: string) {
  input.value = text
  fire(input, "input")
}

describe("NumberInput", () => {
  test("unmount stops a repeating step button", async () => {
    const { host, destroy } = await mountSvelte(field("defaultValue={0}"))
    vi.useFakeTimers()
    try {
      fire(host.querySelector('button[aria-label="Increase"]')!, "pointerdown")
      vi.advanceTimersByTime(450)
      flushSync()
      expect(host.querySelector("input")!.value).toBe("1")
    } finally {
      destroy()
      const pending = vi.getTimerCount()
      vi.useRealTimers()
      expect(pending).toBe(0)
    }
  })

  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`${size}, a value with buttons`, async () => {
      await expectParity(
        <RNumberInput size={size} defaultValue={1234.5} min={0} max={5000} step={0.5} locale="en-US" aria-label="Amount" />,
        field(`size="${size}" defaultValue={1234.5} min={0} max={5000} step={0.5} locale="en-US" aria-label="Amount"`),
      )
    })

  test("leading and trailing text, scrub, a form name, at the minimum", async () => {
    await expectParity(
      <RNumberInput defaultValue={0} min={0} leadingText="$" trailingText="USD" scrub name="price" locale="en-US" />,
      field(`defaultValue={0} min={0} leadingText="$" trailingText="USD" scrub name="price" locale="en-US"`),
    )
  })

  test("empty, disabled, read-only, invalid", async () => {
    await expectParity(<RNumberInput disabled locale="en-US" />, field(`disabled locale="en-US"`))
    await expectParity(<RNumberInput readOnly defaultValue={3} scrub locale="en-US" />, field(`readOnly defaultValue={3} scrub locale="en-US"`))
    await expectParity(<RNumberInput invalid showStepButtons={false} locale="vi-VN" defaultValue={1500.25} />, field(`invalid showStepButtons={false} locale="vi-VN" defaultValue={1500.25}`))
  })

  test("max at or below min throws", async () => {
    await expect(mountSvelte(field(`min={5} max={5}`))).rejects.toThrow(RangeError)
  })

  test("typing, keys, Enter, blur clamps and rounds", async () => {
    const values: (number | null)[] = []
    const { host, destroy } = await mountSvelte(sv(imports, `<NumberInput min={0} max={100} step={5} locale="en-US" onValueChange={(v) => p.values.push(v)} />`, `let p = $props()`), { values })
    const input = host.querySelector("input")!
    input.focus()
    fire(input, "keydown", { key: "ArrowUp" })
    expect(values.at(-1)).toBe(0)
    fire(input, "keydown", { key: "ArrowUp" })
    fire(input, "keydown", { key: "PageUp" })
    expect(values.at(-1)).toBe(55)
    fire(input, "keydown", { key: "End" })
    expect(values.at(-1)).toBe(100)
    type(input, "42")
    fire(input, "keydown", { key: "Enter" })
    expect(values.at(-1)).toBe(40)
    type(input, "abc")
    input.blur()
    flushSync()
    expect(input.getAttribute("aria-invalid")).toBe("true")
    expect(input.value).toBe("abc")
    input.focus()
    type(input, "1000")
    input.blur()
    flushSync()
    expect(values.at(-1)).toBe(100)
    expect(input.value).toBe("100")
    input.focus()
    type(input, "")
    expect(values.at(-1)).toBe(null)
    destroy()
  })

  test("the step buttons, and bind:value follows", async () => {
    const { host, destroy } = await mountSvelte(sv(imports, `<NumberInput bind:value max={10} locale="en-US" /><output>{value}</output>`, `let value = $state(9)`))
    const [down, up] = host.querySelectorAll("button")
    up.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("10")
    expect(up.disabled).toBe(true)
    down.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("9")
    expect(host.querySelector("input")!.value).toBe("9")
    destroy()
  })
})
