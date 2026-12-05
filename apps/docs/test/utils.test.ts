import { beforeAll, describe, expect, test } from "vitest"
import { cn as plain } from "cn"
import { bridges, colorNamespaces } from "@werewolf-ui/tokens/tailwind"

import { cn, werewolfClasses } from "@/registry/werewolf/lib/utils"
import { buildTokens } from "./helpers/tokens"

let names: string[] = []
beforeAll(async () => {
  ;({ names } = await buildTokens())
})

// Flattens a cn class group definition like [{ text: ["text-primary", ...] }] to its literal values.
const literals = (defs: readonly unknown[]): string[] =>
  defs.flatMap((d) => (typeof d === "string" ? [d] : Object.values(d as Record<string, string[]>).flat()))

const fontSizes = werewolfClasses.theme.text.map((t) => `text-${t}`)
const textColors = literals(werewolfClasses.classGroups["text-color"]).map((t) => `text-${t}`)

describe("cn declares every class the token build generates", () => {
  test("color classes match colorNamespaces per property", () => {
    const groupOf: Record<string, (keyof typeof werewolfClasses.classGroups)[]> = {
      "background-color": ["bg-color"],
      "text-color": ["text-color"],
      "border-color": ["border-color", "divide-color"], // Tailwind's divide-* falls back to --border-color
      "outline-color": ["outline-color"],
      "ring-color": ["ring-color"],
      "placeholder-color": ["placeholder-color"],
      fill: ["fill"],
      stroke: ["stroke"],
    }
    for (const [ns, tokens] of Object.entries(colorNamespaces(names))) {
      for (const group of groupOf[ns]) {
        expect(new Set(literals(werewolfClasses.classGroups[group])), `${group} vs --${ns}-*`).toEqual(new Set(tokens))
      }
    }
  })

  test("chart colors are solid fill, fill and stroke utilities", () => {
    for (let i = 1; i <= 8; i++) {
      expect(literals(werewolfClasses.classGroups["bg-color"])).toContain(`chart-${i}`)
      expect(literals(werewolfClasses.classGroups.fill)).toContain(`chart-${i}`)
      expect(literals(werewolfClasses.classGroups.stroke)).toContain(`chart-${i}`)
    }
    expect(cn("fill-chart-1", "fill-chart-2")).toBe("fill-chart-2")
    expect(cn("bg-chart-1", "bg-chart-2")).toBe("bg-chart-2")
  })

  test("scale classes match the bridges and native token names", () => {
    const tw = bridges(names)
      .map(([v]: string[]) => v)
      .filter((v: string) => !v.startsWith("--text-color-"))
    const suffixes = (prefix: string) => tw.filter((v: string) => v.startsWith(prefix) && !v.slice(2).includes("--")).map((v: string) => v.slice(prefix.length))
    const tokenSteps = (prefix: string) => names.filter((n) => n.startsWith(prefix)).map((n) => n.slice(prefix.length))

    expect(new Set(werewolfClasses.theme.text)).toEqual(new Set(suffixes("--text-")))
    expect(new Set(werewolfClasses.theme.font)).toEqual(new Set(suffixes("--font-")))
    expect(new Set(werewolfClasses.theme.leading)).toEqual(new Set(suffixes("--leading-")))
    expect(new Set(literals(werewolfClasses.classGroups.h))).toEqual(new Set(suffixes("--height-")))
    expect(new Set(literals(werewolfClasses.classGroups.w))).toEqual(new Set(suffixes("--width-")))
    expect(new Set(literals(werewolfClasses.classGroups.size))).toEqual(new Set(tokenSteps("size-").filter((s) => /^(element|inline|icon)-/.test(s))))
    for (const group of ["min-h", "min-w"] as const) {
      expect(new Set(literals(werewolfClasses.classGroups[group])).has("inline-md"), group).toBe(true)
    }
    expect(new Set(literals(werewolfClasses.classGroups.duration))).toEqual(new Set(suffixes("--transition-duration-")))
    expect(new Set(werewolfClasses.theme.radius)).toEqual(new Set(tokenSteps("radius-")))
    expect(new Set(werewolfClasses.theme.shadow)).toEqual(new Set(tokenSteps("shadow-")))
    expect(new Set(werewolfClasses.theme.ease)).toEqual(new Set(tokenSteps("ease-")))
    expect(new Set(werewolfClasses.theme["font-weight"])).toEqual(new Set(tokenSteps("font-weight-")))
    expect(new Set(werewolfClasses.theme.spacing)).toEqual(new Set(suffixes("--padding-")))
    expect(new Set(werewolfClasses.theme.blur)).toEqual(new Set(tokenSteps("blur-")))
    expect(new Set(literals(werewolfClasses.classGroups.scale))).toEqual(new Set(tokenSteps("scale-")))
    expect(new Set(literals(werewolfClasses.classGroups.opacity))).toEqual(new Set(tokenSteps("opacity-")))
  })

  test("overlay utilities match the hover and pressed layer tokens", () => {
    const layers = names.filter((n) => /^color-overlay-(hover|pressed)/.test(n)).map((n) => n.slice("color-".length))
    expect(new Set(werewolfClasses.classGroups.overlay)).toEqual(new Set(layers))
  })

  test("gloss utilities match the solids that have highlight and shade tokens", () => {
    const solids = names.flatMap((n) => (n === "color-overlay-highlight-on-material" || n === "color-overlay-highlight-on-raised" ? [] : n.match(/^color-overlay-highlight-on-([a-z]+)$/)?.[1] ?? []))
    expect(solids.length).toBeGreaterThan(0)
    for (const s of solids) expect(names).toContain(`color-overlay-shade-on-${s}`)
    expect(names).toContain("color-overlay-highlight-on-raised")
    expect(names).toContain("color-overlay-shade-on-raised")
    expect(new Set(werewolfClasses.classGroups.gloss)).toEqual(new Set([...solids.map((s) => `gloss-on-${s}`), "bevel-raised"]))
  })
})

describe("material", () => {
  test("material utilities match the material fill tokens", () => {
    const levels = names.flatMap((n) => n.match(/^color-background-material-([a-z]+)$/)?.[1] ?? [])
    expect(new Set(levels)).toEqual(new Set(["thin", "thick", "refract", "clear", "chrome"]))
    expect(new Set(werewolfClasses.classGroups.material)).toEqual(new Set(levels.map((l) => `material-${l}`)))
  })

  test("material levels dedupe, last wins", () => {
    expect(cn("material-thin", "material-thick")).toBe("material-thick")
    expect(cn("material-thick shadow-med", "material-refract")).toBe("shadow-med material-refract")
  })
})

describe("spacing, blur, scale, opacity and focus ring", () => {
  test("spacing steps dedupe per side, last wins", () => {
    expect(cn("px-md", "px-lg")).toBe("px-lg")
    expect(cn("gap-sm", "gap-xs")).toBe("gap-xs")
    expect(cn("gap-2xs", "gap-5xl")).toBe("gap-5xl")
    expect(cn("leading-sm", "leading-md")).toBe("leading-md")
    expect(cn("p-md", "px-lg")).toBe("p-md px-lg")
    expect(cn("px-4", "px-md")).toBe("px-md")
  })

  test("blur, scale, opacity and focus ring", () => {
    expect(cn("backdrop-blur-md", "backdrop-blur-lg")).toBe("backdrop-blur-lg")
    expect(cn("active:scale-pressed", "active:scale-100")).toBe("active:scale-100")
    expect(cn("data-pending:opacity-pending", "data-pending:opacity-disabled")).toBe("data-pending:opacity-disabled")
    expect(cn("opacity-0", "opacity-subtle")).toBe("opacity-subtle")
    expect(cn("focus-visible:focus-ring", "hover:overlay-hover-on-accent")).toBe("focus-visible:focus-ring hover:overlay-hover-on-accent")
    expect(cn("hover:overlay-hover", "hover:overlay-hover-on-accent")).toBe("hover:overlay-hover-on-accent")
  })

  test("gloss dedupes with itself, and stays next to the fill, the overlays and the shadows", () => {
    expect(cn("gloss-on-accent", "gloss-on-danger")).toBe("gloss-on-danger")
    expect(cn("bg-accent", "gloss-on-accent", "hover:overlay-hover-on-accent", "shadow-med")).toBe("bg-accent gloss-on-accent hover:overlay-hover-on-accent shadow-med")
    expect(cn("disabled:shadow-none", "disabled:inset-shadow-none", "disabled:bg-none")).toBe("disabled:shadow-none disabled:inset-shadow-none disabled:bg-none")
  })

  test("the raised bevel is one surface treatment, and shadow-inset merges with the other shadows", () => {
    expect(cn("gloss-on-accent", "bevel-raised")).toBe("bevel-raised")
    expect(cn("bevel-raised", "gloss-on-accent")).toBe("gloss-on-accent")
    expect(cn("bg-background-raised", "bevel-raised", "shadow-low", "hover:overlay-hover")).toBe("bg-background-raised bevel-raised shadow-low hover:overlay-hover")
    expect(cn("shadow-low", "shadow-inset")).toBe("shadow-inset")
    expect(cn("shadow-inset", "shadow-low")).toBe("shadow-low")
    expect(cn("disabled:bg-none", "bevel-raised")).toBe("disabled:bg-none bevel-raised")
  })
})

describe("font size and text color never merge", () => {
  test("text-sm next to text-text-on-accent keeps both, in either order", () => {
    expect(cn("text-sm", "text-text-on-accent")).toBe("text-sm text-text-on-accent")
    expect(cn("text-text-on-accent", "text-sm")).toBe("text-text-on-accent text-sm")
  })

  test("every font size with every text and icon color keeps both", () => {
    expect(fontSizes.length).toBe(11)
    expect(textColors.length).toBeGreaterThan(25)
    for (const size of fontSizes) {
      for (const color of textColors) {
        expect(cn(size, color)).toBe(`${size} ${color}`)
        expect(cn(color, size)).toBe(`${color} ${size}`)
      }
    }
  })

  test("default cn drops a type role next to a color; the Werewolf cn does not", () => {
    expect(plain("text-heading-1", "text-text-primary")).toBe("text-text-primary")
    expect(cn("text-heading-1", "text-text-primary")).toBe("text-heading-1 text-text-primary")
    expect(cn("text-body", "text-text-secondary")).toBe("text-body text-text-secondary")
  })

  test("two font sizes or two text colors still dedupe, last wins", () => {
    for (const a of fontSizes) for (const b of fontSizes) if (a !== b) expect(cn(a, b)).toBe(b)
    expect(cn("text-text-primary", "text-text-on-accent")).toBe("text-text-on-accent")
    expect(cn("text-icon-primary", "text-text-disabled")).toBe("text-text-disabled")
  })
})

describe("other Werewolf scales", () => {
  test("dedupe within one property, last wins", () => {
    expect(cn("rounded-element", "rounded-full")).toBe("rounded-full")
    expect(cn("shadow-low", "shadow-high")).toBe("shadow-high")
    expect(cn("h-element-md", "h-element-lg")).toBe("h-element-lg")
    expect(cn("h-element-lg", "h-element-xl")).toBe("h-element-xl")
    expect(cn("w-element-md", "w-element-lg")).toBe("w-element-lg")
    expect(cn("w-element-xl", "w-element-sm")).toBe("w-element-sm")
    expect(cn("size-element-sm", "size-element-md")).toBe("size-element-md")
    expect(cn("size-element-md", "size-element-xl")).toBe("size-element-xl")
    expect(cn("h-inline-sm", "h-inline-md")).toBe("h-inline-md")
    expect(cn("w-inline-xs", "w-inline-md")).toBe("w-inline-md")
    expect(cn("size-inline-xs", "size-inline-md")).toBe("size-inline-md")
    expect(cn("min-h-inline-xs", "min-h-inline-sm")).toBe("min-h-inline-sm")
    expect(cn("min-w-inline-xs", "min-w-inline-sm")).toBe("min-w-inline-sm")
    expect(cn("h-5", "h-inline-sm")).toBe("h-inline-sm")
    expect(cn("size-icon-sm", "size-icon-lg")).toBe("size-icon-lg")
    expect(cn("h-icon-md", "h-icon-lg")).toBe("h-icon-lg")
    expect(cn("w-icon-sm", "w-icon-md")).toBe("w-icon-md")
    expect(cn("size-4", "size-icon-md")).toBe("size-icon-md")
    expect(cn("[&_svg]:size-icon-md", "[&_svg]:size-icon-lg")).toBe("[&_svg]:size-icon-lg")
    expect(cn("font-medium", "font-semibold")).toBe("font-semibold")
    expect(cn("duration-fast", "duration-200")).toBe("duration-200")
    expect(cn("hover:overlay-hover", "hover:overlay-pressed")).toBe("hover:overlay-pressed")
    expect(cn("bg-accent", "bg-danger")).toBe("bg-danger")
    expect(cn("bg-red", "bg-background-red")).toBe("bg-background-red")
    expect(cn("border-border", "border-border-strong")).toBe("border-border-strong")
  })

  test("different properties stay", () => {
    expect(cn("font-sans", "font-medium")).toBe("font-sans font-medium")
    expect(cn("border", "border-border")).toBe("border border-border")
    expect(cn("disabled:bg-background-gray", "disabled:bg-none")).toBe("disabled:bg-background-gray disabled:bg-none")
    expect(cn("outline-2", "outline-focus-ring")).toBe("outline-2 outline-focus-ring")
  })

  test("joins conditional classes", () => {
    expect(cn("px-4", false && "px-2", { "bg-accent": true, "bg-danger": false }, undefined)).toBe("px-4 bg-accent")
  })
})

test("soft chart backgrounds merge independently from their solid and SVG classes", () => {
  expect(cn("bg-background-chart-1", "bg-background-chart-8")).toBe("bg-background-chart-8")
  expect(cn("fill-chart-1", "fill-background-chart-8")).toBe("fill-background-chart-8")
  expect(cn("bg-background-chart-1", "fill-chart-2")).toBe("bg-background-chart-1 fill-chart-2")
})

test('chart marker borders and SVG shadow levels merge by their own property', () => {
  expect(cn('stroke-border', 'stroke-border-chart-marker')).toBe('stroke-border-chart-marker')
  expect(cn('drop-shadow-low', 'drop-shadow-med')).toBe('drop-shadow-med')
  expect(cn('shadow-low', 'drop-shadow-low')).toBe('shadow-low drop-shadow-low')
})
