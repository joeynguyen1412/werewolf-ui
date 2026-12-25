import { describe, expect, test } from "vitest"

import * as R from "@/registry/werewolf/ui/tabs"
import { sameAsReact } from "./helpers/from-react"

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

// Which tab holds the tab stop before any focus differs by design: React's primitive sets it once mounted.
const IGNORE = /^(?:tabindex|style)$/

describe("Tabs", () => {
  for (const variant of ["underline", "segmented"] as const)
    for (const size of ["sm", "md", "lg", "xl"] as const)
      test(`${variant} ${size}`, async () => {
        await sameAsReact(reactTabs(variant, size), { ignore: IGNORE })
      })
  test("vertical, full width", async () => {
    await sameAsReact(reactTabs("segmented", "md", { orientation: "vertical", fullWidth: true }), { ignore: IGNORE })
  })
})
