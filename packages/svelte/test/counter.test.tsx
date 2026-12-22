import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Counter as ReactCounter } from "@/registry/werewolf/ui/counter"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const counter = sv(ui("counter", "Counter"), `<Counter aria-label="Guests" {...p} />`, "let p = $props()")

function key(input: HTMLInputElement, name: string) {
  input.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
  flushSync()
}

describe("Counter", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("size %s matches React", async (size) => {
    await expectParity(<ReactCounter aria-label="Guests" size={size} defaultValue={2} />, counter, { props: { size, defaultValue: 2 } })
  })

  test.each([
    ["at its min, with a max and a name", { defaultValue: 0, max: 4, name: "guests" }],
    ["at its max", { defaultValue: 4, max: 4 }],
    ["disabled", { defaultValue: 1, disabled: true, name: "guests" }],
    ["read only", { defaultValue: 3, readOnly: true }],
    ["invalid, decimal steps, a class and own labels", { defaultValue: 0.5, step: 0.5, invalid: true, class: "w-40", decrementLabel: "Bớt", incrementLabel: "Thêm" }],
    ["a value off the step snaps to it", { defaultValue: 3, step: 2, min: 0 }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(<ReactCounter aria-label="Guests" id="c" {...(rest as object)} className={className as string | undefined} />, counter, { props: { id: "c", ...props } })
  })

  test("the buttons, the arrow keys, Home, End and typing change the value", async () => {
    const changes: number[] = []
    const { host, destroy } = await mountSvelte(counter, { defaultValue: 2, max: 5, onValueChange: (v: number) => changes.push(v) })
    const input = host.querySelector<HTMLInputElement>('[data-slot="counter-value"]')!
    host.querySelector<HTMLButtonElement>('[data-slot="increment"]')!.click()
    flushSync()
    expect(changes.at(-1)).toBe(3)
    key(input, "ArrowDown")
    expect(changes.at(-1)).toBe(2)
    key(input, "End")
    expect(changes.at(-1)).toBe(5)
    expect(host.querySelector('[data-slot="increment"]')!.hasAttribute("disabled")).toBe(true)
    key(input, "Home")
    expect(changes.at(-1)).toBe(0)
    input.value = "9"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    input.dispatchEvent(new FocusEvent("blur"))
    flushSync()
    expect(changes.at(-1)).toBe(5)
    input.value = "abc"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    input.dispatchEvent(new FocusEvent("blur"))
    flushSync()
    expect(input.value).toBe("5")
    destroy()
  })
})
