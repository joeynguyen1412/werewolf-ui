import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as R from "@/registry/werewolf/ui/input"
import { Textarea as ReactTextarea } from "@/registry/werewolf/ui/textarea"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const icon = <svg data-icon="search" />
const imp = ui("input", "Input", "InputGroup", "InputGroupAddon", "InputGroupButton")

describe("Input", () => {
  for (const size of ["sm", "md", "lg", "xl"] as const)
    test(`bare ${size}`, async () => {
      await expectParity(<R.Input size={size} placeholder="Email" />, sv(imp, `<Input size="${size}" placeholder="Email" />`))
    })
  test.each([
    [{ type: "number" }, `type="number"`],
    [{ invalid: true, "aria-describedby": "err" }, `invalid aria-describedby="err"`],
    [{ disabled: true, defaultValue: "x" }, `disabled defaultValue="x"`],
    [{ className: "w-64" }, `class="w-64"`],
    [{ loading: true }, `loading`],
    [{ clearable: true, defaultValue: "abc", clearLabel: "Clear search", type: "search" }, `clearable defaultValue="abc" clearLabel="Clear search" type="search"`],
    [{ type: "password", showPasswordToggle: true }, `type="password" showPasswordToggle`],
    [{ leadingText: "https://", trailingText: ".com", size: "xl" }, `leadingText="https://" trailingText=".com" size="xl"`],
    [{ leadingText: "USD", disabled: true }, `leadingText="USD" disabled`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<R.Input {...(reactProps as object)} />, sv(imp, `<Input ${attrs} />`))
  })
  test("icons on both sides", async () => {
    await expectParity(
      <R.Input leadingIcon={icon} trailingIcon={icon} />,
      sv(imp, `<Input>{#snippet leadingIcon()}<svg data-icon="search"></svg>{/snippet}{#snippet trailingIcon()}<svg data-icon="search"></svg>{/snippet}</Input>`),
    )
  })
  test("inside an InputGroup with an addon and a button", async () => {
    await expectParity(
      <R.InputGroup size="lg" className="w-80">
        <R.Input className="font-mono" />
        <R.InputGroupAddon>K</R.InputGroupAddon>
        <R.InputGroupButton iconOnly aria-label="Copy">C</R.InputGroupButton>
      </R.InputGroup>,
      sv(imp, `<InputGroup size="lg" class="w-80">
  <Input class="font-mono" />
  <InputGroupAddon>K</InputGroupAddon>
  <InputGroupButton iconOnly aria-label="Copy">C</InputGroupButton>
</InputGroup>`),
    )
  })
  test("bind:value, clear and the password toggle", async () => {
    const calls = { clear: 0 }
    const { host, destroy } = await mountSvelte(
      sv(imp, `<Input bind:value clearable onClear={() => calls.clear++} /><output>{value}</output>`, `let { calls }: { calls: { clear: number } } = $props()\nlet value = $state("abc")`),
      { calls },
    )
    expect(host.querySelector("input")!.value).toBe("abc")
    host.querySelector<HTMLButtonElement>('[data-slot="input-clear"]')!.click()
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("")
    expect(calls.clear).toBe(1)
    const input = host.querySelector("input")!
    input.value = "typed"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("typed")
    destroy()
    const password = await mountSvelte(sv(imp, `<Input type="password" showPasswordToggle />`))
    password.host.querySelector<HTMLButtonElement>('[data-slot="input-password-toggle"]')!.click()
    flushSync()
    expect(password.host.querySelector("input")!.getAttribute("type")).toBe("text")
    expect(password.host.querySelector('[data-slot="input-password-toggle"]')!.getAttribute("aria-pressed")).toBe("true")
    password.destroy()
  })
})

describe("Textarea", () => {
  const timp = ui("textarea", "Textarea")
  for (const size of ["sm", "md", "lg", "xl"] as const)
    for (const resize of ["none", "vertical", "both"] as const)
      test(`${size} ${resize}`, async () => {
        await expectParity(<ReactTextarea size={size} resize={resize} />, sv(timp, `<Textarea size="${size}" resize="${resize}" />`))
      })
  test.each([
    [{ invalid: true, disabled: true }, `invalid disabled`],
    [{ showCount: true, defaultValue: "Hello", className: "w-80" }, `showCount defaultValue="Hello" class="w-80"`],
    [{ showCount: true, maxLength: 160, defaultValue: "Hi", "aria-describedby": "hint" }, `showCount maxlength={160} defaultValue="Hi" aria-describedby="hint"`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<ReactTextarea {...(reactProps as object)} />, sv(timp, `<Textarea ${attrs} />`))
  })
  test("counts what is typed", async () => {
    const { host, destroy } = await mountSvelte(sv(timp, `<Textarea showCount maxlength={10} bind:value /><output>{value}</output>`, `let value = $state("")`))
    const field = host.querySelector("textarea")!
    field.value = "abc"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect(host.querySelector('[data-slot="textarea-count"]')!.textContent).toBe("3 / 10")
    expect(host.querySelector("output")!.textContent).toBe("abc")
    destroy()
  })
})
