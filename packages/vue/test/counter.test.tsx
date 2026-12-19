import { mount } from "@vue/test-utils"
import { describe, expect, test } from "vitest"

import { Counter as ReactCounter } from "@/registry/werewolf/ui/counter"
import { Counter } from "@/registry/werewolf/vue/ui/counter"
import { expectParity } from "./helpers/parity"

describe("Counter", () => {
  test.each(["sm", "md", "lg", "xl"] as const)("size %s matches React", async (size) => {
    await expectParity(<ReactCounter aria-label="Guests" size={size} defaultValue={2} />, Counter, { ariaLabel: "Guests", size, defaultValue: 2 })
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
    await expectParity(<ReactCounter aria-label="Guests" id="c" {...(rest as object)} className={className as string | undefined} />, Counter, { ariaLabel: "Guests", id: "c", ...props })
  })

  test("the buttons, the arrow keys, Home, End and typing change the value", async () => {
    const wrapper = mount(Counter, { props: { ariaLabel: "Guests", defaultValue: 2, max: 5 } })
    const input = wrapper.find("input")
    await wrapper.find('[data-slot="increment"]').trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([3])
    await input.trigger("keydown", { key: "ArrowDown" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([2])
    await input.trigger("keydown", { key: "End" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([5])
    expect(wrapper.find('[data-slot="increment"]').attributes("disabled")).toBeDefined()
    await input.trigger("keydown", { key: "Home" })
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([0])
    await input.setValue("9")
    await input.trigger("blur")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual([5])
    await input.setValue("abc")
    await input.trigger("blur")
    expect((input.element as HTMLInputElement).value).toBe("5")
  })
})
