import { IconRocket as ReactRocket } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Stepper as ReactStepper } from "@/registry/werewolf/ui/stepper"
import { expectParity, mountSvelte, sv, svelteHtml, ui } from "./helpers/parity"

const steps = [
  { id: "account", label: "Account", description: "Email and password" },
  { id: "team", label: "Team" },
  { id: "billing", label: "Billing", description: "Card details" },
  { id: "launch", label: "Launch" },
]
const noop = () => {}
const stepper = sv(ui("stepper", "Stepper"), "<Stepper {...p} />", "let p = $props()")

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
    await expectParity(<ReactStepper {...(all as { steps: typeof steps; current: number })} onStepSelect={noop} className={className as string | undefined} />, stepper, { props: { steps, onStepSelect: noop, ...props } })
  })

  test("a step's own icon replaces its number, like React's step.icon", async () => {
    const withIcon = steps.map((s) => (s.id === "launch" ? { ...s, icon: <ReactRocket size={16} /> } : s))
    await expectParity(
      <ReactStepper steps={withIcon} current={0} />,
      sv(
        [ui("stepper", "Stepper"), `import IconRocket from "@tabler/icons-svelte-runes/icons/rocket"`],
        `{#snippet rocket()}<IconRocket size={16} />{/snippet}
<Stepper steps={p.steps.map((s) => (s.id === "launch" ? { ...s, icon: rocket } : s))} current={0} />`,
        "let p = $props()",
      ),
      { props: { steps } },
    )
  })

  test("a completed step takes the user back with onStepSelect", async () => {
    let selected = -1
    const { host, destroy } = await mountSvelte(stepper, { steps, current: 2, onStepSelect: (index: number) => (selected = index) })
    const buttons = host.querySelectorAll<HTMLButtonElement>('[data-slot="stepper-back-button"]')
    expect(buttons.length).toBe(2)
    buttons[1].click()
    flushSync()
    expect(selected).toBe(1)
    destroy()
  })

  test("a completed step without onStepSelect throws, like React", async () => {
    await expect(svelteHtml(stepper, { steps, current: 1 })).rejects.toThrow(TypeError)
  })
})
