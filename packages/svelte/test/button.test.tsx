import { describe, expect, test } from "vitest"

import spec from "../../../components/button.spec.json"
import { Button as ReactButton } from "@/registry/werewolf/ui/button"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const variants = spec.props.variant.values as ("solid" | "secondary")[]
const sizes = spec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const icon = (name: string) => <svg data-icon={name} />
const button = ui("button", "Button")

describe("Button", () => {
  for (const variant of variants)
    for (const size of sizes)
      test(`${variant} ${size}`, async () => {
        await expectParity(<ReactButton variant={variant} size={size}>Save</ReactButton>, sv(button, `<Button variant="${variant}" size="${size}">Save</Button>`))
      })

  test.each([
    [{ iconOnly: true, "aria-label": "Add" }, `iconOnly aria-label="Add"`],
    [{ iconOnly: true, shape: "circle", "aria-label": "Add" }, `iconOnly shape="circle" aria-label="Add"`],
    [{ fullWidth: true }, `fullWidth`],
    [{ disabled: true }, `disabled`],
    [{ type: "submit" }, `type="submit"`],
    [{ className: "rounded-full" }, `class="rounded-full"`],
    [{ loading: true }, `loading`],
    [{ loading: true, loadingText: "Saving" }, `loading loadingText="Saving"`],
    [{ loadingText: "Saving" }, `loadingText="Saving"`],
  ] as const)("%o", async (reactProps, attrs) => {
    await expectParity(<ReactButton {...(reactProps as object)}>Save</ReactButton>, sv(button, `<Button ${attrs}>Save</Button>`))
  })

  test("icons on both sides, loading with a leading icon", async () => {
    for (const loading of [false, true]) {
      await expectParity(
        <ReactButton leadingIcon={icon("lead")} trailingIcon={icon("trail")} loading={loading}>Save</ReactButton>,
        sv(button, `<Button loading={${loading}}>
  {#snippet leadingIcon()}<svg data-icon="lead"></svg>{/snippet}
  {#snippet trailingIcon()}<svg data-icon="trail"></svg>{/snippet}
  Save
</Button>`),
      )
    }
  })

  test("child renders its own element with button styles", async () => {
    const { svelte } = await expectParity(
      <ReactButton asChild variant="secondary"><a href="/docs">Docs</a></ReactButton>,
      sv(button, `<Button variant="secondary">{#snippet child({ props })}<a href="/docs" {...props}>Docs</a>{/snippet}</Button>`),
    )
    expect(svelte).toMatch(/^<a /)
  })

  test("a loading button ignores presses", async () => {
    const presses = { count: 0 }
    const { host, destroy } = await mountSvelte(
      sv(button, `<Button {loading} onclick={() => presses.count++}>Save</Button>`, `let { loading, presses }: { loading: boolean; presses: { count: number } } = $props()`),
      { loading: true, presses },
    )
    host.querySelector("button")!.click()
    expect(presses.count).toBe(0)
    destroy()
    const second = await mountSvelte(
      sv(button, `<Button {loading} onclick={() => presses.count++}>Save</Button>`, `let { loading, presses }: { loading: boolean; presses: { count: number } } = $props()`),
      { loading: false, presses },
    )
    second.host.querySelector("button")!.click()
    expect(presses.count).toBe(1)
    second.destroy()
  })
})
