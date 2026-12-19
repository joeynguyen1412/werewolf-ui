import { h } from "vue"
import { mount } from "@vue/test-utils"
import { IconRocket as ReactRocket } from "@tabler/icons-react"
import { IconRocket } from "@tabler/icons-vue"
import { describe, expect, test } from "vitest"

import { Stepper as ReactStepper } from "@/registry/werewolf/ui/stepper"
import { Stepper } from "@/registry/werewolf/vue/ui/stepper"
import { expectParity } from "./helpers/parity"

const steps = [
  { id: "account", label: "Account", description: "Email and password" },
  { id: "team", label: "Team" },
  { id: "billing", label: "Billing", description: "Card details" },
  { id: "launch", label: "Launch" },
]
const noop = () => {}

describe("Stepper", () => {
  test.each([
    ["horizontal, first step", { current: 0 }],
    ["horizontal, size sm, third step", { current: 2, size: "sm" }],
    ["vertical, size lg, second step", { current: 1, orientation: "vertical", size: "lg" }],
    ["an error and its own labels", { current: 1, steps: steps.map((s) => (s.id === "billing" ? { ...s, status: "error" as const } : s)), statusLabels: { error: "có lỗi", goBack: "quay lại" } }],
    ["a class", { current: 3, class: "max-w-lg" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    const all = { steps, ...rest }
    await expectParity(<ReactStepper {...(all as { steps: typeof steps; current: number })} onStepSelect={noop} className={className as string | undefined} />, Stepper, { steps, onStepSelect: noop, ...props })
  })

  test("a step's own icon replaces its number, like React's step.icon", async () => {
    const withIcon = steps.map((s) => (s.id === "launch" ? { ...s, icon: <ReactRocket size={16} /> } : s))
    await expectParity(<ReactStepper steps={withIcon} current={0} />, Stepper, { steps, current: 0 }, { icon: ({ step }: { step: { id: string } }) => (step.id === "launch" ? h(IconRocket, { size: 16 }) : null) })
  })

  test("a completed step takes the user back with @step-select", async () => {
    let selected = -1
    const wrapper = mount(Stepper, { props: { steps, current: 2, onStepSelect: (index: number) => (selected = index) } })
    const buttons = wrapper.findAll('[data-slot="stepper-back-button"]')
    expect(buttons.length).toBe(2)
    await buttons[1].trigger("click")
    expect(selected).toBe(1)
  })

  test("a completed step without @step-select throws, like React", () => {
    expect(() => mount(Stepper, { props: { steps, current: 1 } })).toThrow(TypeError)
  })
})
