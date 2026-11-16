// @vitest-environment jsdom
// Markup and token bindings, then opening and closing in jsdom. Keyboard from the WAI-ARIA APG modal dialog pattern.
import fs from "node:fs"
import path from "node:path"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/sheet.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"
import { contentsWithout } from "./helpers/dialog-title"
import {
  dialogCloseClassName,
  dialogDescriptionClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  sheetContentVariants,
  sheetFooterClassName,
} from "@/registry/werewolf/ui/sheet"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const sheetSpec = spec as unknown as ComponentSpec
type Side = "top" | "right" | "bottom" | "left"
type Size = "sm" | "md" | "lg" | "full"
const sides = sheetSpec.props.side.values as Side[]
const sizes = sheetSpec.props.size.values as Size[]
// The primitive moves focus back to the trigger on the next task.
const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
const classesOf = (side: Side, size: Size) => sheetContentVariants({ side, size }).split(" ")

describe("Sheet markup", () => {
  test("the trigger opens a dialog", () => {
    const out = renderToStaticMarkup(
      <Sheet>
        <SheetTrigger>Edit project</SheetTrigger>
      </Sheet>
    )
    expect(out).toContain('aria-haspopup="dialog"')
    expect(out).toContain('data-slot="sheet-trigger"')
  })

  test.each([
    ["top", "border-b", "rounded-b-page"],
    ["right", "border-s", "rounded-s-page"],
    ["bottom", "border-t", "rounded-t-page"],
    ["left", "border-e", "rounded-e-page"],
  ] as const)("side=%s: the border and page corners only on the side that faces the content", (side, border, corner) => {
    const classes = classesOf(side, "md")
    expect(classes).toEqual(expect.arrayContaining([border, corner]))
    expect(classes.filter((c) => c.startsWith("rounded-"))).toEqual([corner])
    expect(classes.filter((c) => /^border-[tbse]$/.test(c))).toEqual([border])
  })

  test("size sets the width on the sides and the height on the top and bottom; full has no corners", () => {
    expect(sizes.map((size) => classesOf("right", size).filter((c) => c.startsWith("max-w-")))).toEqual([["max-w-panel-sm"], ["max-w-panel-lg"], ["max-w-2xl"], []])
    expect(sizes.map((size) => classesOf("bottom", size).filter((c) => /^(max-)?h-/.test(c)))).toEqual([["max-h-1/3"], ["max-h-1/2"], ["max-h-3/4"], ["h-dvh"]])
    for (const side of sides) expect(classesOf(side, "full").filter((c) => c.startsWith("rounded-")), side).toEqual([])
  })

  test("it slides in only when the user allows motion; otherwise it fades in", () => {
    for (const side of sides) {
      const classes = classesOf(side, "md")
      const slide = classes.filter((c) => /translate-[xy]-/.test(c))
      expect(slide.length, side).toBe(1)
      expect(slide[0], side).toMatch(/^motion-safe:starting:-?translate-[xy]-full$/)
      expect(classes).toEqual(expect.arrayContaining(["starting:opacity-0", "duration-slow", "ease-enter"]))
    }
  })

  test("the footer sits at the end of the panel", () => {
    expect(sheetFooterClassName.split(" ")).toContain("mt-auto")
  })
})

describe("Sheet in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const content = () => document.querySelector('[data-slot="sheet-content"]') as HTMLElement | null

  function Example({ side }: { side?: Side }) {
    return (
      <Sheet>
        <SheetTrigger id="trigger">Edit project</SheetTrigger>
        <SheetContent side={side}>
          <SheetHeader>
            <SheetTitle>Edit project</SheetTitle>
            <SheetDescription>Changes are visible to everyone on your team.</SheetDescription>
          </SheetHeader>
          <SheetFooter>
            <button type="button">Save</button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    )
  }

  test("opens a modal dialog named by its title, on the right by default, with a named close button", async () => {
    await act(async () => root.render(<Example />))
    await act(async () => (document.getElementById("trigger") as HTMLButtonElement).click())
    const panel = content()!
    expect(panel.getAttribute("role")).toBe("dialog")
    expect(panel.getAttribute("data-side")).toBe("right")
    const title = document.getElementById(panel.getAttribute("aria-labelledby")!)
    expect(title?.textContent).toBe("Edit project")
    expect(panel.querySelector('[data-slot="sheet-close-button"]')!.textContent).toBe("Close")
    expect(document.querySelector('[data-slot="sheet-overlay"]')).not.toBeNull()
  })

  test("Escape closes it and returns focus to the trigger", async () => {
    await act(async () => root.render(<Example side="left" />))
    const trigger = document.getElementById("trigger") as HTMLButtonElement
    await act(async () => trigger.focus())
    await act(async () => trigger.click())
    await act(async () => {
      content()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    })
    await tick()
    expect(content()).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })
})

describe("Sheet matches components/sheet.spec.json", () => {
  test.each(sides.flatMap((side) => sizes.map((size) => [side, size] as const)))("side=%s size=%s applies every bound token", (side, size) => {
    const byPart: Record<string, Set<string>> = {
      overlay: new Set(dialogOverlayClassName.split(" ")),
      content: new Set(classesOf(side, size)),
      header: new Set(dialogHeaderClassName.split(" ")),
      title: new Set(dialogTitleClassName.split(" ")),
      description: new Set(dialogDescriptionClassName.split(" ")),
      footer: new Set(sheetFooterClassName.split(" ")),
      close: new Set(dialogCloseClassName.split(" ")),
      icon: new Set(dialogCloseClassName.split(" ")),
      hitArea: new Set(dialogCloseClassName.split(" ")),
    }
    const missing = bindingsFor(sheetSpec, { side, size })
      .filter((b) => b.part !== "handle" && b.part !== "handleRow")
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// The dialog primitive does not warn when the title is missing, so the repo checks every SheetContent statically.
describe("every SheetContent has a SheetTitle", () => {
  const skip = new Set(["node_modules", ".next", "dist", ".git", "test"])
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (skip.has(e.name)) return []
      const full = path.join(dir, e.name)
      return e.isDirectory() ? walk(full) : /\.(tsx|jsx)$/.test(e.name) ? [full] : []
    })
  const missing = (code: string, file?: string) => contentsWithout(code, "SheetContent", "SheetTitle", file)

  test("source files", () => {
    const files = [path.join(repoRoot, "registry"), path.join(repoRoot, "apps/docs")].flatMap(walk)
    expect(files.filter((f) => missing(fs.readFileSync(f, "utf8"), f) > 0).map((f) => path.relative(repoRoot, f))).toEqual([])
  })

  test("spec examples", () => {
    const examples = fs
      .readdirSync(path.join(repoRoot, "components"))
      .filter((f) => f.endsWith(".spec.json"))
      .flatMap((f) =>
        (JSON.parse(fs.readFileSync(path.join(repoRoot, "components", f), "utf8")).examples ?? []).map((e: { title: string; code: string }) => ({
          where: `${f} example "${e.title}"`,
          code: e.code,
        }))
      )
    expect(examples.filter((e: { code: string }) => missing(`export const Example = () => (<>\n${e.code}\n</>)`) > 0).map((e: { where: string }) => e.where)).toEqual([])
  })
})
