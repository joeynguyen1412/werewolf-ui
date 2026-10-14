// Markup and token bindings. Checklist: WAI-ARIA progressbar role (name, valuenow, valuemin, valuemax, valuetext).
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/progress.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Progress,
  progressHeaderClassName,
  progressIndicatorClassName,
  progressLabelClassName,
  progressValueClassName,
  progressVariants,
  progressWrapperClassName,
} from "@/registry/werewolf/ui/progress"

const progressSpec = spec as ComponentSpec
type Size = "sm" | "md"
const sizes = progressSpec.props.size.values as Size[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const bar = (markup: string) => markup.match(/<div role="progressbar"[^>]*>/)![0]
const attr = (tag: string, name: string) => tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1]

describe("Progress markup", () => {
  test("a progressbar with its value, range and the percentage as value text", () => {
    const tag = bar(html(<Progress aria-label="Upload" value={40} />))
    expect(attr(tag, "aria-valuenow")).toBe("40")
    expect(attr(tag, "aria-valuemin")).toBe("0")
    expect(attr(tag, "aria-valuemax")).toBe("100")
    expect(attr(tag, "aria-valuetext")).toBe("40%")
    expect(attr(tag, "data-state")).toBe("loading")
  })

  test("the fill is as long as the share that is done: the empty share is what it slides back by", () => {
    expect(html(<Progress aria-label="Import" value={3} max={12} />)).toContain('style="--progress-empty:75%"')
    const classes = progressIndicatorClassName.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["w-full", "-translate-x-(--progress-empty)", "rtl:translate-x-(--progress-empty)"]))
  })

  test("values outside 0 to max are clamped", () => {
    const over = bar(html(<Progress aria-label="Upload" value={140} />))
    expect([attr(over, "aria-valuenow"), attr(over, "aria-valuetext"), attr(over, "data-state")]).toEqual(["100", "100%", "complete"])
    const under = bar(html(<Progress aria-label="Upload" value={-5} />))
    expect([attr(under, "aria-valuenow"), attr(under, "aria-valuetext")]).toEqual(["0", "0%"])
  })

  test("no value, or null, is indeterminate: no value, no value text, a third of the track in the middle", () => {
    for (const out of [html(<Progress aria-label="Export" />), html(<Progress aria-label="Export" value={null} />)]) {
      const tag = bar(out)
      expect(attr(tag, "aria-valuenow")).toBeUndefined()
      expect(attr(tag, "aria-valuetext")).toBeUndefined()
      expect(attr(tag, "data-state")).toBe("indeterminate")
      expect(out).not.toContain("style=")
    }
    expect(progressIndicatorClassName.split(" ")).toEqual(expect.arrayContaining(["data-[state=indeterminate]:w-1/3", "data-[state=indeterminate]:mx-auto"]))
  })

  test("label sits above the track and names it; the visible percentage is hidden from screen readers", () => {
    const out = html(<Progress label="Uploading report.pdf" value={40} showValue />)
    const labelId = out.match(/<span data-slot="progress-label" id="([^"]+)"/)![1]
    expect(out).toMatch(/^<div data-slot="progress-wrapper"/)
    expect(attr(bar(out), "aria-labelledby")).toBe(labelId)
    expect(out).toContain('<span data-slot="progress-value" aria-hidden="true"')
    expect(out).toContain(">40%</span>")
  })

  test("without label or showValue the track is the root and takes className", () => {
    const out = html(<Progress aria-label="Sync" value={10} className="max-w-sm" />)
    expect(out).toMatch(/^<div role="progressbar"/)
    expect(attr(bar(out), "class")!.split(" ")).toContain("max-w-sm")
  })

  test("the fill grows and pulses only when the user allows motion", () => {
    const classes = progressIndicatorClassName.split(" ")
    // translate, not width: the fill moves on the compositor and its rounded end keeps its shape.
    expect(classes).toEqual(expect.arrayContaining(["motion-safe:transition-[translate]", "data-[state=indeterminate]:motion-safe:animate-pulse"]))
    expect(classes.filter((c) => c.startsWith("transition") || c.startsWith("animate-"))).toEqual([])
  })

  test("the track is the soft gray fill, not the sunken one: it has to show where 100% is", () => {
    expect(progressVariants().split(" ")).toContain("bg-background-gray")
    expect(progressVariants().split(" ")).not.toContain("bg-background-sunken")
  })
})

describe("Progress matches components/progress.spec.json", () => {
  test.each(sizes)("size=%s applies every bound token", (size) => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(progressVariants({ size }).split(" ")),
      indicator: new Set(progressIndicatorClassName.split(" ")),
      wrapper: new Set(progressWrapperClassName.split(" ")),
      header: new Set(progressHeaderClassName.split(" ")),
      label: new Set(progressLabelClassName.split(" ")),
      value: new Set(progressValueClassName.split(" ")),
    }
    const missing = bindingsFor(progressSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example renders a named progressbar", () => {
    for (const example of progressSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const tag = bar(out)
      const labelledBy = attr(tag, "aria-labelledby")
      expect(!!attr(tag, "aria-label") || (!!labelledBy && out.includes(`id="${labelledBy}"`)), example.title).toBe(true)
    }
  })
})

// Type check only (tsc): a progress bar is always named.
export function ProgressNeedsAName() {
  return (
    <>
      {/* @ts-expect-error a name is required: label, aria-label or aria-labelledby */}
      <Progress value={40} />
      <Progress label="Uploading report.pdf" value={40} />
      <Progress aria-label="Upload" value={40} />
      <Progress aria-labelledby="upload-heading" value={40} />
    </>
  )
}
