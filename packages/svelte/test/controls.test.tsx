import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { Checkbox as ReactCheckbox } from "@/registry/werewolf/ui/checkbox"
import { Label as ReactLabel } from "@/registry/werewolf/ui/label"
import { Switch as ReactSwitch } from "@/registry/werewolf/ui/switch"
import { Toggle as ReactToggle } from "@/registry/werewolf/ui/toggle"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

describe("Label", () => {
  const imp = ui("label", "Label")
  test.each([
    [{}, ``],
    [{ required: true }, `required`],
    [{ optional: true, optionalText: "Tùy chọn" }, `optional optionalText="Tùy chọn"`],
    [{ disabled: true, htmlFor: "email" }, `disabled for="email"`],
    [{ tooltip: "Used to sign in", tooltipLabel: "About email" }, `tooltip="Used to sign in" tooltipLabel="About email"`],
    [{ tooltip: "Used to sign in", tooltipLabel: "About email", "data-slot": "field-label", className: "w-full" }, `tooltip="Used to sign in" tooltipLabel="About email" data-slot="field-label" class="w-full"`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<ReactLabel {...(reactProps as object)}>Email</ReactLabel>, sv(imp, `<Label ${attrs}>Email</Label>`))
  })
})

describe("Switch", () => {
  const imp = ui("switch", "Switch")
  for (const size of ["md", "lg", "xl"] as const)
    for (const checked of [false, true])
      test(`${size} ${checked ? "on" : "off"}`, async () => {
        await expectParity(<ReactSwitch size={size} checked={checked} aria-label="Wi-Fi" />, sv(imp, `<Switch size="${size}" checked={${checked}} aria-label="Wi-Fi" />`))
      })
  test("disabled with a label and a description", async () => {
    await expectParity(
      <ReactSwitch label="Wi-Fi" description="Joins known networks" disabled required defaultChecked className="mt-md" />,
      sv(imp, `<Switch label="Wi-Fi" description="Joins known networks" disabled required defaultChecked class="mt-md" />`),
    )
  })
  test("bind:checked toggles on press", async () => {
    const { host, destroy } = await mountSvelte(sv(imp, `<Switch bind:checked aria-label="Wi-Fi" /><output>{checked}</output>`, `let checked = $state(false)`))
    host.querySelector<HTMLButtonElement>('[data-slot="switch"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    expect(host.querySelector('[data-slot="switch"]')!.getAttribute("aria-checked")).toBe("true")
    destroy()
  })
})

describe("Checkbox", () => {
  const imp = ui("checkbox", "Checkbox")
  for (const checked of [false, true, "indeterminate"] as const)
    test(String(checked), async () => {
      await expectParity(<ReactCheckbox checked={checked} aria-label="Done" />, sv(imp, `<Checkbox checked={${JSON.stringify(checked)}} aria-label="Done" />`))
    })
  test("invalid, labelled, described", async () => {
    await expectParity(<ReactCheckbox invalid label="Terms" description="Read them first" required />, sv(imp, `<Checkbox invalid label="Terms" description="Read them first" required />`))
  })
  test("disabled and checked", async () => {
    await expectParity(<ReactCheckbox disabled defaultChecked aria-label="Done" />, sv(imp, `<Checkbox disabled defaultChecked aria-label="Done" />`))
  })
  test("a press turns partly on to on, then off", async () => {
    const { host, destroy } = await mountSvelte(sv(imp, `<Checkbox bind:checked aria-label="Done" /><output>{checked}</output>`, `let checked = $state<boolean | "indeterminate">("indeterminate")`))
    const box = host.querySelector<HTMLButtonElement>('[data-slot="checkbox"]')!
    box.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    box.click()
    flushSync()
    expect(box.getAttribute("aria-checked")).toBe("false")
    destroy()
  })
})

describe("Toggle", () => {
  const imp = ui("toggle", "Toggle")
  for (const variant of ["default", "outline"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      for (const pressed of [false, true])
        test(`${variant} ${size} ${pressed}`, async () => {
          await expectParity(<ReactToggle variant={variant} size={size} pressed={pressed}>Bold</ReactToggle>, sv(imp, `<Toggle variant="${variant}" size="${size}" pressed={${pressed}}>Bold</Toggle>`))
        })
  test("icon only, disabled", async () => {
    await expectParity(<ReactToggle iconOnly aria-label="Bold" disabled>B</ReactToggle>, sv(imp, `<Toggle iconOnly aria-label="Bold" disabled>B</Toggle>`))
  })
  test("a press toggles bind:pressed", async () => {
    const { host, destroy } = await mountSvelte(sv(imp, `<Toggle bind:pressed aria-label="Bold">B</Toggle><output>{pressed}</output>`, `let pressed = $state(false)`))
    host.querySelector<HTMLButtonElement>('[data-slot="toggle"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("true")
    expect(host.querySelector('[data-slot="toggle"]')!.getAttribute("aria-pressed")).toBe("true")
    destroy()
  })
})
