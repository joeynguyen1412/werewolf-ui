// @vitest-environment jsdom
// Which web corners tailwind.css smooths. The rules come from the generator; each element is resolved the way a browser
// would (last matching rule wins, `inherit` takes the parent's value), over class strings the registry components export.
import { describe, expect, test } from "vitest"

import alias from "../../../tokens/alias.json"
import { resolveTheme } from "@werewolf-ui/tokens/resolve"
import { cornerSmoothingRules } from "@werewolf-ui/tokens/tailwind"
import { avatarImageClassName, avatarVariants } from "@/registry/werewolf/ui/avatar"
import { tabsIndicatorVariants, tabsListVariants, tabsTriggerVariants } from "@/registry/werewolf/ui/tabs"

const SMOOTH = "superellipse(calc(1 + var(--corner-smoothing)))"

function rulesFor(radius: string) {
  const { dark } = resolveTheme({ accent: "#111111", "gray-tint": 0, "radius-base": radius }, alias as never)
  return cornerSmoothingRules(Object.keys(dark), dark)
}

function shapeOf(rules: ReturnType<typeof rulesFor>, el: Element): string {
  let value: string | undefined
  for (const rule of rules) if (el.matches(rule.selectors.join(","))) value = rule.value
  if (value === "inherit") return el.parentElement ? shapeOf(rules, el.parentElement) : "round"
  return value ?? "round"
}

const el = (className: string, ...children: Element[]) => {
  const node = document.createElement("span")
  node.className = className
  node.append(...children)
  return node
}

describe("web corner smoothing", () => {
  const circle = () => {
    const photo = el(avatarImageClassName)
    const fallback = el("inline-flex size-full items-center justify-center overflow-hidden rounded-[inherit]")
    return { root: el(avatarVariants({ shape: "circle" }), photo, fallback), photo, fallback }
  }

  test("a circular Avatar and the photo and fallback inside it stay round", () => {
    const rules = rulesFor("default")
    const { root, photo, fallback } = circle()
    document.body.append(root)
    expect([root, photo, fallback].map((node) => shapeOf(rules, node))).toEqual(["round", "round", "round"])
  })

  test("a square Avatar is smoothed and its photo takes the same corner, in the default preset only", () => {
    const root = el(avatarVariants({ shape: "square" }), el(avatarImageClassName))
    document.body.append(root)
    expect(shapeOf(rulesFor("default"), root)).toBe(SMOOTH)
    expect(shapeOf(rulesFor("default"), root.firstElementChild!)).toBe(SMOOTH)
    expect(shapeOf(rulesFor("sharp"), root)).toBe("round")
    expect(shapeOf(rulesFor("pill"), root)).toBe("round")
    expect(shapeOf(rulesFor("pill"), root.firstElementChild!)).toBe("round")
  })

  test("sharp and pill are not smoothed anywhere, so their corners keep their full radius", () => {
    for (const preset of ["sharp", "pill"]) {
      const rules = rulesFor(preset)
      expect(rules, preset).toEqual([])
      for (const cls of ["rounded-item", "rounded-container", "rounded-page", "rounded-t-page", "rounded-[max(calc(var(--radius-page)-var(--spacing-xs)),0px)]"]) {
        expect(shapeOf(rules, el(cls)), `${preset} ${cls}`).toBe("round")
      }
    }
  })

  test("round is smoothed like default: the same radii as pill with eased corners", () => {
    for (const preset of ["default", "round"]) expect(shapeOf(rulesFor(preset), el("rounded-container")), preset).toBe(SMOOTH)
  })

  test("segmented Tabs stay capsules under pill, including the track, the indicator and the trigger", () => {
    const track = el(tabsListVariants({ variant: "segmented" }), el(tabsIndicatorVariants({ variant: "segmented" })), el(tabsTriggerVariants({ variant: "segmented" })))
    document.body.append(track)
    const parts = [track, ...Array.from(track.children)]
    expect(parts.map((node) => shapeOf(rulesFor("pill"), node))).toEqual(["round", "round", "round"])
    expect(parts.map((node) => shapeOf(rulesFor("default"), node))).toEqual([SMOOTH, SMOOTH, SMOOTH])
  })

  test("a corner that no radius token sets is never smoothed, on any side", () => {
    const rules = rulesFor("default")
    for (const cls of ["rounded-full", "rounded-s-full", "rounded-e-full", "rounded-tl-full", "rounded-t-full", "rounded-none", "rounded-[3px]", "p-md"]) {
      expect(shapeOf(rules, el(cls)), cls).toBe("round")
    }
  })

  test("every side of every radius step is smoothed, and so are arbitrary corners built from a radius token", () => {
    const rules = rulesFor("default")
    for (const cls of ["rounded-t-page", "rounded-es-inner", "rounded-ee-inner", "rounded-s-element", "md:rounded-page", "before:rounded-inner", "rounded-item", "rounded-[max(calc(var(--radius-page)-var(--spacing-xs)),0px)]", "first:rounded-t-[calc(var(--radius-container)-1px)]"]) {
      expect(shapeOf(rules, el(cls)), cls).toBe(SMOOTH)
    }
  })
})
