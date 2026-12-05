import fs from "node:fs"
import path from "node:path"
import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/dialog.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { repoRoot } from "./helpers/tokens"
import { dialogContentsWithoutTitle } from "./helpers/dialog-title"
import {
  Dialog,
  DialogTrigger,
  dialogCloseClassName,
  dialogContentClassName,
  dialogContentVariants,
  dialogDescriptionClassName,
  dialogFooterClassName,
  dialogHeaderClassName,
  dialogOverlayClassName,
  dialogTitleClassName,
} from "@/registry/werewolf/ui/dialog"

const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const dialogSpec = spec as ComponentSpec

const allTokenClasses = () =>
  new Set(
    [
      dialogOverlayClassName,
      dialogContentClassName,
      dialogHeaderClassName,
      dialogTitleClassName,
      dialogDescriptionClassName,
      dialogFooterClassName,
      dialogCloseClassName,
    ]
      .join(" ")
      .split(/\s+/)
  )

describe("Dialog", () => {
  test("trigger renders as a button with dialog semantics", () => {
    const out = html(
      <Dialog>
        <DialogTrigger>Open</DialogTrigger>
      </Dialog>
    )
    expect(out).toContain('data-slot="dialog-trigger"')
    expect(out).toContain('aria-haspopup="dialog"')
    expect(out).toContain(">Open</button>")
  })

  test("content uses shadow-high and radius-shell", () => {
    const classes = new Set(dialogContentClassName.split(/\s+/))
    expect(classes.has("shadow-high")).toBe(true)
    expect(classes.has("rounded-shell")).toBe(true)
    expect(classes.has("bg-background-raised")).toBe(true)
    // Open animation on the Sheet pattern: fades in, scales in only when the user allows motion. It closes at once.
    expect(classes.has("duration-slow")).toBe(true)
    expect(classes.has("ease-enter")).toBe(true)
    expect(classes.has("starting:opacity-0")).toBe(true)
    expect(classes.has("motion-safe:starting:scale-95")).toBe(true)
  })

  test("size sets only the widest the panel gets (full also the height); md is the default", () => {
    const sizes = dialogSpec.props.size.values as ("sm" | "md" | "lg" | "xl" | "full")[]
    expect(dialogSpec.props.size.default).toBe("md")
    const widths = Object.fromEntries(sizes.map((size) => [size, dialogContentVariants({ size }).split(/\s+/).filter((c) => c.startsWith("max-w-"))]))
    expect(widths).toEqual({ sm: ["max-w-md"], md: ["max-w-lg"], lg: ["max-w-2xl"], xl: ["max-w-4xl"], full: ["max-w-none"] })
    expect(dialogContentClassName).toBe(dialogContentVariants({ size: "md" }))
    const base = new Set(dialogContentVariants({ size: "sm" }).split(/\s+/))
    for (const size of sizes) {
      const classes = new Set(dialogContentVariants({ size }).split(/\s+/))
      // Every size keeps the viewport margin, the scroll and the surface; only the width (and full's height) changes.
      for (const c of ["w-[calc(100%-2*var(--spacing-lg))]", "max-h-[calc(100dvh-2*var(--spacing-lg))]", "overflow-y-auto", "shadow-high"]) {
        expect(classes.has(c), `${size}: ${c}`).toBe(true)
      }
      const added = [...classes].filter((c) => !base.has(c) && !c.startsWith("max-w-"))
      expect(added, size).toEqual(size === "full" ? ["h-[calc(100dvh-2*var(--spacing-lg))]"] : [])
    }
  })

  test("overlay uses the scrim token", () => {
    const classes = new Set(dialogOverlayClassName.split(/\s+/))
    expect(classes.has("bg-overlay-scrim")).toBe(true)
    // The overlay only renders while open, so an open-state copy of the scrim would change nothing.
    expect(classes.has("data-[state=open]:bg-overlay-scrim")).toBe(false)
  })

  test("close control keeps a size-target-min hit area and icon-sized target", () => {
    const classes = new Set(dialogCloseClassName.split(/\s+/))
    for (const c of [
      "before:absolute",
      "before:min-h-(--size-target-min)",
      "before:min-w-(--size-target-min)",
      "h-element-sm",
      "rounded-element",
      "text-icon-secondary",
      "[&_svg]:text-icon-secondary",
    ]) {
      expect(classes.has(c), c).toBe(true)
    }
  })
})

describe("Dialog matches components/dialog.spec.json", () => {
  test("applies every bound token across parts", () => {
    const classes = allTokenClasses()
    const missing = bindingsFor(dialogSpec, {})
      .filter((b) => !classes.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// The dialog primitive (1.1.23) does not warn when DialogTitle is missing, so the repo checks it statically. The TypeScript parser reads
// real JSX only (strings, template literals and comments are not JSX), and each <DialogContent> element must contain
// its own <DialogTitle>. Code outside the repo is wolf lint's job.
describe("every DialogContent has a DialogTitle", () => {
  const skip = new Set(["node_modules", ".next", "dist", ".git", "test"])
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (skip.has(e.name)) return []
      const full = path.join(dir, e.name)
      return e.isDirectory() ? walk(full) : /\.(tsx|jsx)$/.test(e.name) ? [full] : []
    })
  const sources = [path.join(repoRoot, "registry"), path.join(repoRoot, "apps/docs")].flatMap(walk)
  const specExamples = fs
    .readdirSync(path.join(repoRoot, "components"))
    .filter((f) => f.endsWith(".spec.json"))
    .flatMap((f) => {
      const parsed = JSON.parse(fs.readFileSync(path.join(repoRoot, "components", f), "utf8"))
      return (parsed.examples ?? []).map((e: { title: string; code: string }) => ({ where: `${f} example "${e.title}"`, code: e.code }))
    })

  test("the check ignores strings and comments, and checks each dialog on its own", () => {
    const stringOnly = [
      `const EXAMPLE = "<DialogContent><DialogTitle>x</DialogTitle></DialogContent>"`,
      "// <DialogTitle>in a comment</DialogTitle>",
      `export const A = () => <DialogContent><p>no title</p></DialogContent>`,
    ].join("\n")
    expect(dialogContentsWithoutTitle(stringOnly)).toBe(1)
    const twoDialogs = `export const B = () => (
  <>
    <DialogContent><DialogHeader><DialogTitle>One</DialogTitle></DialogHeader></DialogContent>
    <DialogContent><p>Two, no title</p></DialogContent>
  </>
)`
    expect(dialogContentsWithoutTitle(twoDialogs)).toBe(1)
    expect(dialogContentsWithoutTitle(`export const C = () => <DialogContent><DialogTitle>ok</DialogTitle></DialogContent>`)).toBe(0)
  })

  test("source files", () => {
    const missing = sources
      .filter((file) => dialogContentsWithoutTitle(fs.readFileSync(file, "utf8"), file) > 0)
      .map((file) => path.relative(repoRoot, file))
    expect(missing).toEqual([])
  })

  test("spec examples", () => {
    const missing = specExamples
      .filter((e: { code: string }) => dialogContentsWithoutTitle(`export const Example = () => (<>\n${e.code}\n</>)`) > 0)
      .map((e: { where: string }) => e.where)
    expect(missing).toEqual([])
  })
})
