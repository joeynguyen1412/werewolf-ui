import { describe, expect, test } from "vitest"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/angular/ui/tabs"
import * as R from "@/registry/werewolf/ui/tabs"
import { change, key, show } from "./helpers/act"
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

  test.each([
    ["first", "a", ["0", "-1", "-1"]],
    ["middle", "b", ["-1", "0", "-1"]],
    ["last", "c", ["-1", "-1", "0"]],
  ])("@for with %s initial value renders without NG0950 and keeps roving tabStop", (_, selected, expected) => {
    const opts = [
      { id: "a", label: "Account" },
      { id: "b", label: "Billing" },
      { id: "c", label: "Settings" },
    ]
    const { host, fixture, destroy } = show(
      [Tabs, TabsList, TabsTrigger, TabsContent],
      `<div wwTabs [(value)]="selected">
        <div wwTabsList aria-label="Sections">
          @for (opt of opts; track opt.id) {<button wwTabsTrigger [value]="opt.id">{{ opt.label }}</button>}
        </div>
        @for (opt of opts; track opt.id) {<ww-tabs-content [value]="opt.id">{{ opt.label }}</ww-tabs-content>}
      </div>`,
      { opts, selected },
    )
    const tabs = () => [...host.querySelectorAll<HTMLElement>('[role="tab"]')]
    expect(tabs().map((tab) => tab.getAttribute("tabindex"))).toEqual(expected)
    expect(tabs().map((tab) => tab.getAttribute("aria-selected"))).toEqual(opts.map((opt) => String(opt.id === selected)))
    // Re-mounting via @if must also avoid NG0950 and preserve the tab stop.
    destroy()
    const remount = show(
      [Tabs, TabsList, TabsTrigger, TabsContent],
      `@if (shown) {<div wwTabs [(value)]="selected"><div wwTabsList aria-label="Sections">@for (opt of opts; track opt.id) {<button wwTabsTrigger [value]="opt.id">{{ opt.label }}</button>}</div></div>}`,
      { opts, selected, shown: false },
    )
    change(remount.fixture, { shown: true })
    const remounted = [...remount.host.querySelectorAll<HTMLElement>('[role="tab"]')]
    expect(remounted.map((tab) => tab.getAttribute("tabindex"))).toEqual(expected)
    const active = remounted.find((tab) => tab.getAttribute("tabindex") === "0")!
    active.focus()
    key(active, "ArrowRight")
    remount.draw()
    expect(remounted.filter((tab) => tab.getAttribute("tabindex") === "0")).toHaveLength(1)
    expect(remounted[(opts.findIndex((opt) => opt.id === selected) + 1) % opts.length].getAttribute("tabindex")).toBe("0")
    remount.destroy()
    fixture.destroy()
  })
})
