import { IconRocket as ReactRocket } from "@tabler/icons-react"
import { describe, test } from "vitest"

import { Stepper as ReactStepper } from "@/registry/werewolf/ui/stepper"
import { sameAsReact } from "./helpers/from-react"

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
    await sameAsReact(<ReactStepper {...(all as { steps: typeof steps; current: number })} onStepSelect={noop} className={className as string | undefined} />)
  })

  test("a step's own icon replaces its number, like React's step.icon", async () => {
    const withIcon = steps.map((s) => (s.id === "launch" ? { ...s, icon: <ReactRocket size={16} /> } : s))
    await sameAsReact(<ReactStepper steps={withIcon} current={0} />)
  })
})
