import { describe, expect, test } from "vitest"

import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/angular/ui/radio-group"
import { ToggleGroup, ToggleGroupItem } from "@/registry/werewolf/angular/ui/toggle-group"
import * as RR from "@/registry/werewolf/ui/radio-group"
import * as RT from "@/registry/werewolf/ui/toggle-group"
import { change, key, show } from "./helpers/act"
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
  test.each([
    ["first", "a", ["0", "-1", "-1"]],
    ["middle", "b", ["-1", "0", "-1"]],
    ["last", "c", ["-1", "-1", "0"]],
  ])("@for with %s initial value renders without NG0950 and keeps roving tabStop", (_, selected, expected) => {
    const opts = [
      { id: "a", label: "Free" },
      { id: "b", label: "Pro" },
      { id: "c", label: "Team" },
    ]
    const { host, destroy } = show(
      [RadioGroup, RadioGroupItem],
      `<ww-radio-group [(value)]="selected" aria-label="Plan">@for (opt of opts; track opt.id) {<ww-radio-group-item [value]="opt.id" [label]="opt.label" />}</ww-radio-group>`,
      { opts, selected },
    )
    const radios = [...host.querySelectorAll<HTMLElement>('[role="radio"]')]
    expect(radios.map((radio) => radio.getAttribute("tabindex"))).toEqual(expected)
    expect(radios.map((radio) => radio.getAttribute("aria-checked"))).toEqual(opts.map((opt) => String(opt.id === selected)))
    destroy()

    const remount = show(
      [RadioGroup, RadioGroupItem],
      `@if (shown) {<ww-radio-group [(value)]="selected" aria-label="Plan">@for (opt of opts; track opt.id) {<ww-radio-group-item [value]="opt.id" [label]="opt.label" />}</ww-radio-group>}`,
      { opts, selected, shown: false },
    )
    change(remount.fixture, { shown: true })
    const remounted = [...remount.host.querySelectorAll<HTMLElement>('[role="radio"]')]
    expect(remounted.map((radio) => radio.getAttribute("tabindex"))).toEqual(expected)
    const active = remounted.find((radio) => radio.getAttribute("tabindex") === "0")!
    active.focus()
    key(active, "ArrowDown")
    remount.draw()
    expect(remounted[(opts.findIndex((opt) => opt.id === selected) + 1) % opts.length].getAttribute("tabindex")).toBe("0")
    remount.destroy()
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
  test.each([
    ["single", "b", ["-1", "0", "-1"]],
    ["multiple", ["b"], ["-1", "0", "-1"]],
  ] as const)("%s @for with non-first initial value renders without NG0950 and keeps roving tabStop", (type, selected, expected) => {
    const opts = [
      { id: "a", label: "Left" },
      { id: "b", label: "Center" },
      { id: "c", label: "Right" },
    ]
    const { host, destroy } = show(
      [ToggleGroup, ToggleGroupItem],
      `<div wwToggleGroup type="${type}" [(value)]="selected" aria-label="Align">@for (opt of opts; track opt.id) {<button wwToggleGroupItem [value]="opt.id">{{ opt.label }}</button>}</div>`,
      { opts, selected },
    )
    const items = [...host.querySelectorAll<HTMLElement>('[data-slot="toggle-group-item"]')]
    expect(items.map((item) => item.getAttribute("tabindex"))).toEqual(expected)
    destroy()

    const remount = show(
      [ToggleGroup, ToggleGroupItem],
      `@if (shown) {<div wwToggleGroup type="${type}" [(value)]="selected" aria-label="Align">@for (opt of opts; track opt.id) {<button wwToggleGroupItem [value]="opt.id">{{ opt.label }}</button>}</div>}`,
      { opts, selected, shown: false },
    )
    change(remount.fixture, { shown: true })
    const remounted = [...remount.host.querySelectorAll<HTMLElement>('[data-slot="toggle-group-item"]')]
    expect(remounted.map((item) => item.getAttribute("tabindex"))).toEqual(expected)
    const active = remounted.find((item) => item.getAttribute("tabindex") === "0")!
    active.focus()
    key(active, "ArrowRight")
    remount.draw()
    expect(remounted[2].getAttribute("tabindex")).toBe("0")
    remount.destroy()
  })
})
