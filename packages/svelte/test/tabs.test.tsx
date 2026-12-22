import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as R from "@/registry/werewolf/ui/tabs"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imp = ui("tabs", "Tabs", "TabsList", "TabsTrigger", "TabsContent")

const reactTabs = (variant: "underline" | "segmented", size: "sm" | "md" | "lg" | "xl", props: { orientation?: "vertical"; fullWidth?: boolean } = {}) => (
  <R.Tabs defaultValue="a" orientation={props.orientation}>
    <R.TabsList variant={variant} size={size} fullWidth={props.fullWidth} aria-label="Sections">
      <R.TabsTrigger value="a">Account</R.TabsTrigger>
      <R.TabsTrigger value="b" disabled>Billing</R.TabsTrigger>
      <R.TabsTrigger value="c" iconOnly aria-label="Settings">S</R.TabsTrigger>
    </R.TabsList>
    <R.TabsContent value="a" pending pendingLabel="Loading account">One</R.TabsContent>
    <R.TabsContent value="b">Two</R.TabsContent>
  </R.Tabs>
)
const svelteTabs = (variant: string, size: string, props: { orientation?: "vertical"; fullWidth?: boolean } = {}, binding = `defaultValue="a"`) =>
  sv(
    imp,
    `<Tabs ${binding} ${props.orientation ? `orientation="${props.orientation}"` : ""}>
  <TabsList variant="${variant}" size="${size}" fullWidth={${Boolean(props.fullWidth)}} aria-label="Sections">
    <TabsTrigger value="a">Account</TabsTrigger>
    <TabsTrigger value="b" disabled>Billing</TabsTrigger>
    <TabsTrigger value="c" iconOnly aria-label="Settings">S</TabsTrigger>
  </TabsList>
  <TabsContent value="a" pending pendingLabel="Loading account">One</TabsContent>
  <TabsContent value="b">Two</TabsContent>
</Tabs>`,
    binding.startsWith("bind") ? `let value = $state("a")` : "",
  )

// Which tab holds the tab stop before any focus differs by design: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|style)$/

describe("Tabs", () => {
  for (const variant of ["underline", "segmented"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await expectParity(reactTabs(variant, size), svelteTabs(variant, size), { ignore: IGNORE })
      })
  test("vertical, full width", async () => {
    await expectParity(reactTabs("segmented", "md", { orientation: "vertical", fullWidth: true }), svelteTabs("segmented", "md", { orientation: "vertical", fullWidth: true }), { ignore: IGNORE })
  })
  test("a press selects the tab and updates bind:value; the arrow keys move and select", async () => {
    const { host, destroy } = await mountSvelte(svelteTabs("underline", "md", {}, "bind:value") + `\n<output>{value}</output>`)
    const tabs = host.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabs[2].dispatchEvent(new MouseEvent("mousedown", { button: 0, bubbles: true }))
    flushSync()
    expect(host.querySelector("output")!.textContent).toBe("c")
    expect(tabs[2].getAttribute("aria-selected")).toBe("true")
    tabs[2].focus()
    tabs[2].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))
    flushSync()
    // Billing is disabled, so the keys skip it, and the end wraps round to Account.
    expect(document.activeElement).toBe(tabs[0])
    expect(host.querySelector("output")!.textContent).toBe("a")
    destroy()
  })
})
