import { describe, expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"

import spec from "../../../components/dialog.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Dialog,
  DialogTrigger,
  dialogCloseClassName,
  dialogContentClassName,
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

  test("content uses shadow-high and radius-page", () => {
    const classes = new Set(dialogContentClassName.split(/\s+/))
    expect(classes.has("shadow-high")).toBe(true)
    expect(classes.has("rounded-page")).toBe(true)
    expect(classes.has("bg-background-raised")).toBe(true)
    expect(classes.has("duration-slow")).toBe(true)
    expect(classes.has("ease-enter")).toBe(true)
  })

  test("overlay uses the scrim token", () => {
    const classes = new Set(dialogOverlayClassName.split(/\s+/))
    expect(classes.has("bg-overlay-scrim")).toBe(true)
    expect(classes.has("data-[state=open]:bg-overlay-scrim")).toBe(true)
  })

  test("close control keeps a size-target-min hit area and Phosphor-sized target", () => {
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
