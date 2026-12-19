import { describe, expect, test } from "vitest"
import { h } from "vue"
import { mount } from "@vue/test-utils"

import spec from "../../../components/button.spec.json"
import { Button as ReactButton } from "@/registry/werewolf/ui/button"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { expectParity } from "./helpers/parity"

const variants = spec.props.variant.values as ("solid" | "secondary")[]
const sizes = spec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const icon = (name: string) => <svg data-icon={name} />
const vicon = (name: string) => () => h("svg", { "data-icon": name })

describe("Button", () => {
  for (const variant of variants)
    for (const size of sizes)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactButton variant={variant} size={size}>Save</ReactButton>, Button, { variant, size }, { default: () => "Save" })
      })

  test.each([
    [{ iconOnly: true, "aria-label": "Add" }, { iconOnly: true, "aria-label": "Add" }],
    [{ iconOnly: true, shape: "circle", "aria-label": "Add" }, { iconOnly: true, shape: "circle", "aria-label": "Add" }],
    [{ fullWidth: true }, { fullWidth: true }],
    [{ disabled: true }, { disabled: true }],
    [{ type: "submit" }, { type: "submit" }],
    [{ className: "rounded-full" }, { class: "rounded-full" }],
    [{ loading: true }, { loading: true }],
    [{ loading: true, loadingText: "Saving" }, { loading: true, loadingText: "Saving" }],
    [{ loadingText: "Saving" }, { loadingText: "Saving" }],
  ] as const)("%o", async (reactProps, vueProps) => {
    await expectParity(<ReactButton {...(reactProps as object)}>Save</ReactButton>, Button, vueProps, { default: () => "Save" })
  })

  test("icons on both sides, loading with a leading icon", async () => {
    for (const loading of [false, true]) {
      await expectParity(
        <ReactButton leadingIcon={icon("lead")} trailingIcon={icon("trail")} loading={loading}>Save</ReactButton>,
        Button,
        { loading },
        { default: () => "Save", "leading-icon": vicon("lead"), "trailing-icon": vicon("trail") },
      )
    }
  })

  test("asChild renders the child with button styles", async () => {
    const { vue } = await expectParity(
      <ReactButton asChild variant="secondary"><a href="/docs">Docs</a></ReactButton>,
      Button,
      { asChild: true, variant: "secondary" },
      { default: () => h("a", { href: "/docs" }, "Docs") },
    )
    expect(vue).toMatch(/^<a /)
  })

  test("a loading button ignores presses", async () => {
    let presses = 0
    const wrapper = mount(Button, { props: { loading: true, onClick: () => presses++ }, slots: { default: () => "Save" } })
    await wrapper.trigger("click")
    expect(presses).toBe(0)
    await wrapper.setProps({ loading: false })
    await wrapper.trigger("click")
    expect(presses).toBe(1)
  })
})
