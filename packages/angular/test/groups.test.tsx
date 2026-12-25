import { describe, expect, test } from "vitest"

import * as RR from "@/registry/werewolf/ui/radio-group"
import * as RT from "@/registry/werewolf/ui/toggle-group"
import { sameAsReact } from "./helpers/from-react"

// Which item holds the roving tab stop before any focus differs: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|data-active|style)$/

describe("RadioGroup", () => {
  for (const variant of ["default", "card"] as const)
    for (const orientation of ["vertical", "horizontal"] as const)
      test(`${variant} ${orientation}`, async () => {
        await sameAsReact(<RR.RadioGroup variant={variant} orientation={orientation} defaultValue="a" aria-label="Plan">
            <RR.RadioGroupItem value="a" label="Free" description="For one person" />
            <RR.RadioGroupItem value="b" label="Team" disabled />
            <RR.RadioGroupItem value="c" aria-label="Other" />
          </RR.RadioGroup>, { ignore: IGNORE })
      })
  test("a disabled group dims every label", async () => {
    await sameAsReact(<RR.RadioGroup disabled aria-label="Plan"><RR.RadioGroupItem value="a" label="Free" /></RR.RadioGroup>, { ignore: IGNORE })
  })
})

describe("ToggleGroup", () => {
  for (const type of ["single", "multiple"] as const)
    for (const variant of ["default", "outline"] as const)
      for (const size of ["sm", "md", "lg", "xl"] as const)
        test(`${type} ${variant} ${size}`, async () => {
          const reactValue = type === "single" ? { defaultValue: "b" } : { defaultValue: ["a", "b"] }
          await sameAsReact(<RT.ToggleGroup type={type as "single"} {...(reactValue as { defaultValue: string })} variant={variant} size={size} aria-label="Align">
              <RT.ToggleGroupItem value="a">Left</RT.ToggleGroupItem>
              <RT.ToggleGroupItem value="b">Center</RT.ToggleGroupItem>
              <RT.ToggleGroupItem value="c" iconOnly aria-label="Right" disabled>R</RT.ToggleGroupItem>
            </RT.ToggleGroup>, { ignore: IGNORE })
        })
})
