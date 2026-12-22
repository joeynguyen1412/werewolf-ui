import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RR from "@/registry/werewolf/ui/radio-group"
import * as RT from "@/registry/werewolf/ui/toggle-group"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

// Which item holds the roving tab stop before any focus differs: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|data-active|style)$/
const radios = ui("radio-group", "RadioGroup", "RadioGroupItem")
const toggles = ui("toggle-group", "ToggleGroup", "ToggleGroupItem")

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
          sv(radios, `<RadioGroup variant="${variant}" orientation="${orientation}" defaultValue="a" aria-label="Plan">
  <RadioGroupItem value="a" label="Free" description="For one person" />
  <RadioGroupItem value="b" label="Team" disabled />
  <RadioGroupItem value="c" aria-label="Other" />
</RadioGroup>`),
          { ignore: IGNORE },
        )
      })
  test("a disabled group dims every label", async () => {
    await expectParity(
      <RR.RadioGroup disabled aria-label="Plan"><RR.RadioGroupItem value="a" label="Free" /></RR.RadioGroup>,
      sv(radios, `<RadioGroup disabled aria-label="Plan"><RadioGroupItem value="a" label="Free" /></RadioGroup>`),
      { ignore: IGNORE },
    )
  })
  test("a press picks the option, and the arrow keys pick the next", async () => {
    const { host, destroy } = await mountSvelte(
      sv(radios, `<RadioGroup bind:value aria-label="Plan"><RadioGroupItem value="a" aria-label="A" /><RadioGroupItem value="b" aria-label="B" /></RadioGroup><output>{value}</output>`, `let value = $state<string | undefined>()`),
    )
    const items = host.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    items[1].click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("b")
    items[1].focus()
    items[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }))
    flushSync()
    expect(document.activeElement).toBe(items[0])
    expect(host.querySelector("output")!.textContent).toBe("a")
    destroy()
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
            sv(toggles, `<ToggleGroup type="${type}" defaultValue={${JSON.stringify(reactValue.defaultValue)}} variant="${variant}" size="${size}" aria-label="Align">
  <ToggleGroupItem value="a">Left</ToggleGroupItem>
  <ToggleGroupItem value="b">Center</ToggleGroupItem>
  <ToggleGroupItem value="c" iconOnly aria-label="Right" disabled>R</ToggleGroupItem>
</ToggleGroup>`),
            { ignore: IGNORE },
          )
        })
  test("a press turns an item on, and one item holds the Tab stop", async () => {
    const { host, destroy } = await mountSvelte(
      sv(toggles, `<ToggleGroup type="single" bind:value aria-label="Align"><ToggleGroupItem value="a">A</ToggleGroupItem><ToggleGroupItem value="b">B</ToggleGroupItem></ToggleGroup><output>{value}</output>`, `let value = $state<string | string[] | undefined>()`),
    )
    const items = host.querySelectorAll<HTMLButtonElement>('[data-slot="toggle-group-item"]')
    expect([...items].map((item) => item.tabIndex)).toEqual([0, -1])
    items[1].click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("b")
    expect([...items].map((item) => item.tabIndex)).toEqual([-1, 0])
    destroy()
  })
})
