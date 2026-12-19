import { describe, expect, test } from "vitest"
import { mount } from "@vue/test-utils"

import { Textarea as ReactTextarea } from "@/registry/werewolf/ui/textarea"
import { Toggle as ReactToggle } from "@/registry/werewolf/ui/toggle"
import { Textarea } from "@/registry/werewolf/vue/ui/textarea"
import { Toggle } from "@/registry/werewolf/vue/ui/toggle"
import { expectParity } from "./helpers/parity"

describe("Textarea", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const resize of ["none", "vertical", "both"] as const)
      test(`${size} ${resize}`, async () => {
        await expectParity(<ReactTextarea size={size} resize={resize} />, Textarea, { size, resize })
      })
  test.each([
    [{ invalid: true, disabled: true }, { invalid: true, disabled: true }],
    [{ showCount: true, defaultValue: "Hello", className: "w-80" }, { showCount: true, defaultValue: "Hello", class: "w-80" }],
    [{ showCount: true, maxLength: 160, defaultValue: "Hi", "aria-describedby": "hint" }, { showCount: true, maxlength: 160, defaultValue: "Hi", "aria-describedby": "hint" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    const { vue, react } = await expectParity(<ReactTextarea {...(reactProps as object)} />, Textarea, vueProps)
    expect(vue.includes(">Hello<") || vue.includes(">Hi<")).toBe(react.includes(">Hello<") || react.includes(">Hi<"))
  })
  test("counts what is typed", async () => {
    const wrapper = mount(Textarea, { props: { showCount: true, maxlength: 10 } })
    await wrapper.get("textarea").setValue("abc")
    expect(wrapper.get('[data-slot="textarea-count"]').text()).toBe("3 / 10")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["abc"])
  })
})

describe("Toggle", () => {
  for (const variant of ["default", "outline"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      for (const pressed of [false, true])
        test(`${variant} ${size} ${pressed}`, async () => {
          await expectParity(<ReactToggle variant={variant} size={size} pressed={pressed}>Bold</ReactToggle>, Toggle, { variant, size, pressed }, { default: () => "Bold" })
        })
  test("icon only, disabled", async () => {
    await expectParity(<ReactToggle iconOnly aria-label="Bold" disabled>B</ReactToggle>, Toggle, { iconOnly: true, "aria-label": "Bold", disabled: true }, { default: () => "B" })
  })
  test("press toggles v-model:pressed", async () => {
    const wrapper = mount(Toggle, { props: { "aria-label": "Bold" }, slots: { default: () => "B" } })
    await wrapper.get('[data-slot="toggle"]').trigger("click")
    expect(wrapper.emitted("update:pressed")?.at(-1)).toEqual([true])
    expect(wrapper.get('[data-slot="toggle"]').attributes("aria-pressed")).toBe("true")
  })
})
