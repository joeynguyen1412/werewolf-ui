import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RF from "@/registry/werewolf/ui/field"
import { Input as RInput } from "@/registry/werewolf/ui/input"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = [ui("field", "Field", "FieldLabel", "FieldControl", "FieldDescription", "FieldError"), ui("input", "Input")]

describe("Field", () => {
  for (const orientation of ["vertical", "horizontal"] as const)
    for (const state of ["plain", "required", "disabled", "error"] as const)
      test(`${orientation}, ${state}`, async () => {
        const error = state === "error" ? "Use at least 8 characters." : ""
        await expectParity(
          <RF.Field orientation={orientation} required={state === "required"} disabled={state === "disabled"} name="password">
            <RF.FieldLabel optional={state === "plain"}>Password</RF.FieldLabel>
            <RF.FieldControl><RInput type="password" /></RF.FieldControl>
            <RF.FieldDescription>Eight characters or more.</RF.FieldDescription>
            <RF.FieldError>{error}</RF.FieldError>
          </RF.Field>,
          sv(
            imports,
            `<Field orientation="${orientation}" required={${state === "required"}} disabled={${state === "disabled"}} name="password">
  <FieldLabel optional={${state === "plain"}}>Password</FieldLabel>
  <FieldControl>{#snippet child({ props })}<Input {...props} type="password" />{/snippet}</FieldControl>
  <FieldDescription>Eight characters or more.</FieldDescription>
  <FieldError>{error}</FieldError>
</Field>`,
            `const error = ${JSON.stringify(error)}`,
          ),
        )
      })

  test("an error that appears links itself to the control and marks it invalid", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<Field><FieldLabel>Email</FieldLabel><FieldControl>{#snippet child({ props })}<input {...props} type="email" />{/snippet}</FieldControl><FieldError>{error}</FieldError></Field><button onclick={() => (error = error ? "" : "Enter an email address.")}>toggle</button>`,
        `let error = $state("")`,
      ),
    )
    const input = () => host.querySelector("input")!
    const toggle = () => {
      host.querySelector<HTMLButtonElement>("button:not([data-slot])")!.click()
      flushSync()
    }
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve))
      flushSync()
    }
    expect(input().getAttribute("aria-invalid")).toBeNull()
    expect(host.querySelector('[data-slot="field-error"]')).toBeNull()
    toggle()
    await settle()
    const errorId = host.querySelector('[data-slot="field-error"]')!.id
    expect(input().getAttribute("aria-describedby")).toBe(errorId)
    expect(input().getAttribute("aria-invalid")).toBe("true")
    expect(host.querySelector("label")!.getAttribute("for")).toBe(input().id)
    toggle()
    await settle()
    expect(input().getAttribute("aria-describedby")).toBeNull()
    expect(host.querySelector('[data-slot="field-error"]')).toBeNull()
    destroy()
  })
})
