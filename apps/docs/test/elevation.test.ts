import { describe, expect, test } from "vitest"

import { commandClassName } from "@/registry/werewolf/ui/command"
import { dialogContentClassName } from "@/registry/werewolf/ui/dialog"
import { dropdownMenuContentClassName } from "@/registry/werewolf/ui/dropdown-menu"
import { popoverContentClassName } from "@/registry/werewolf/ui/popover"
import { selectContentClassName } from "@/registry/werewolf/ui/select"
import { sheetContentVariants } from "@/registry/werewolf/ui/sheet"
import { toastClassName } from "@/registry/werewolf/ui/toast"
import { tooltipContentClassName } from "@/registry/werewolf/ui/tooltip"

// Floating panels in dark get their edge from the shadow token (a 1px inset light line along the top, DESIGN.md 7.1).
// The edge is inset, so it sits inside the panel's own border and never adds a second outline next to it: the border
// stays. It must stay in any case: forced-colors mode drops every box-shadow (edge included) and the fill, and paints
// each border, transparent ones too, in the system color, so the border is the panel's only outline there.
const classes = (className: string) => new Set(className.split(/\s+/))
const BORDER_COLOR = /^border-(border(-[a-z]+)?|transparent)$/

const panels: Record<string, string> = {
  Popover: popoverContentClassName,
  Tooltip: tooltipContentClassName,
  Toast: toastClassName,
  Command: commandClassName,
  DropdownMenu: dropdownMenuContentClassName,
  Select: selectContentClassName,
  Dialog: dialogContentClassName,
}

describe("floating panels keep a border for forced-colors mode", () => {
  for (const [name, className] of Object.entries(panels)) {
    test(`${name} has a 1px border with a border color, never removed`, () => {
      const c = classes(className)
      expect(c.has("border"), `${name}: border`).toBe(true)
      expect([...c].some((x) => BORDER_COLOR.test(x)), `${name}: border color`).toBe(true)
      for (const gone of ["border-0", "border-none", "border-hidden"]) expect(c.has(gone), `${name}: ${gone}`).toBe(false)
    })
  }

  test("Sheet keeps the border on the side that faces the content", () => {
    for (const [side, edge] of [["top", "border-b"], ["right", "border-s"], ["bottom", "border-t"], ["left", "border-e"]] as const) {
      const c = classes(sheetContentVariants({ side }))
      expect(c.has(edge), `${side}: ${edge}`).toBe(true)
      expect(c.has("border-border"), `${side}: border-border`).toBe(true)
    }
  })

  test("Tooltip's border is transparent, not removed: the inverse fill already stands apart, forced colors still draw it", () => {
    const c = classes(tooltipContentClassName)
    expect(c.has("border")).toBe(true)
    expect(c.has("border-transparent")).toBe(true)
  })

  test("shadowed panels use an elevation shadow, so dark mode gives them its edge with no class of their own", () => {
    for (const [name, className] of Object.entries(panels)) {
      if (name === "Command") continue // inline panel on the page; inside CommandDialog the Dialog draws the shadow
      expect([...classes(className)].some((x) => /^shadow-(low|med|high)$/.test(x)), name).toBe(true)
    }
  })
})
