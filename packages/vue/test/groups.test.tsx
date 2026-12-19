import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import * as RR from "@/registry/werewolf/ui/radio-group"
import * as RT from "@/registry/werewolf/ui/toggle-group"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/vue/ui/radio-group"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/vue/ui/toggle-group"
import { expectParity } from "./helpers/parity"

// Which item holds the roving tab stop before any focus, and dir, differ between the two primitives with no visible or
// spoken effect.
const IGNORE = /^(?:tabindex|dir|data-active)$/

describe("RadioGroup", () => {
  for (const variant of ["default", "card"] as const)
    for (const orientation of ["vertical", "horizontal"] as const)
      test(`${variant} ${orientation}`, async () => {
        await expectParity(
          <RR.RadioGroup variant={variant} orientation={orientation} defaultValue="a" aria-label="Plan">
            <RR.RadioGroupItem value="a" label="Free" description="For one person" />
            <RR.RadioGroupItem value="b" label="Team" disabled />
            <RR.RadioGroupItem value="c" aria-label="Other" />
          </RR.RadioGroup>,
          RadioGroup,
          { variant, orientation, defaultValue: "a", "aria-label": "Plan" },
          {
            default: () => [
              h(RadioGroupItem, { value: "a", label: "Free", description: "For one person" }),
              h(RadioGroupItem, { value: "b", label: "Team", disabled: true }),
              h(RadioGroupItem, { value: "c", "aria-label": "Other" }),
            ],
          },
          { ignore: IGNORE },
        )
      })
  test("a disabled group dims every label", async () => {
    await expectParity(
      <RR.RadioGroup disabled aria-label="Plan"><RR.RadioGroupItem value="a" label="Free" /></RR.RadioGroup>,
      RadioGroup,
      { disabled: true, "aria-label": "Plan" },
      { default: () => [h(RadioGroupItem, { value: "a", label: "Free" })] },
      { ignore: IGNORE },
    )
  })
  test("a press picks the option", async () => {
    const wrapper = mount(RadioGroup, { props: { "aria-label": "Plan" }, slots: { default: () => [h(RadioGroupItem, { value: "a", "aria-label": "A" }), h(RadioGroupItem, { value: "b", "aria-label": "B" })] } })
    await wrapper.findAll('[role="radio"]')[1].trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["b"])
  })
})

describe("ToggleGroup", () => {
  for (const type of ["single", "multiple"] as const)
    for (const variant of ["default", "outline"] as const)
      for (const size of ["sm", "md", "lg", "xl"] as const)
        test(`${type} ${variant} ${size}`, async () => {
          const reactValue = type === "single" ? { defaultValue: "b" } : { defaultValue: ["a", "b"] }
          await expectParity(
            <RT.ToggleGroup type={type as "single"} {...(reactValue as { defaultValue: string })} variant={variant} size={size} aria-label="Align">
              <RT.ToggleGroupItem value="a">Left</RT.ToggleGroupItem>
              <RT.ToggleGroupItem value="b">Center</RT.ToggleGroupItem>
              <RT.ToggleGroupItem value="c" iconOnly aria-label="Right" disabled>R</RT.ToggleGroupItem>
            </RT.ToggleGroup>,
            ToggleGroup,
            { type, ...reactValue, variant, size, "aria-label": "Align" },
            {
              default: () => [
                h(ToggleGroupItem, { value: "a" }, () => "Left"),
                h(ToggleGroupItem, { value: "b" }, () => "Center"),
                h(ToggleGroupItem, { value: "c", iconOnly: true, "aria-label": "Right", disabled: true }, () => "R"),
              ],
            },
            { ignore: IGNORE },
          )
        })
  test("a press turns an item on", async () => {
    const wrapper = mount(ToggleGroup, { props: { type: "single", "aria-label": "Align" }, slots: { default: () => [h(ToggleGroupItem, { value: "a" }, () => "A"), h(ToggleGroupItem, { value: "b" }, () => "B")] } })
    await wrapper.findAll('[data-slot="toggle-group-item"]')[1].trigger("click")
    expect(wrapper.emitted("update:value")?.at(-1)).toEqual(["b"])
  })
})
