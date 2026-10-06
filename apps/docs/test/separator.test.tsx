import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/separator.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Separator,
  separatorLabelClassName,
  separatorLineClassName,
  separatorVariants,
  separatorWrapperClassName,
} from "@/registry/werewolf/ui/separator"

const separatorSpec = spec as ComponentSpec
type Orientation = "horizontal" | "vertical"
const orientations = separatorSpec.props.orientation.values as Orientation[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Separator markup", () => {
  test("decorative by default: no role a screen reader reads, horizontal", () => {
    const out = html(<Separator />)
    expect(out).toMatch(/^<div data-slot="separator" data-orientation="horizontal" role="none"/)
    expect(out).not.toContain("aria-orientation")
  })

  test("decorative={false} is a separator; only a vertical one names its orientation", () => {
    expect(html(<Separator decorative={false} />)).toMatch(/role="separator"(?![^>]*aria-orientation)/)
    expect(html(<Separator decorative={false} orientation="vertical" />)).toContain('role="separator" aria-orientation="vertical"')
  })

  test("a 1px divider line: the top border across, the start border down, so it follows the reading direction", () => {
    expect(separatorVariants({ orientation: "horizontal" }).split(" ")).toEqual(expect.arrayContaining(["border-t", "w-full", "border-border"]))
    expect(separatorVariants({ orientation: "vertical" }).split(" ")).toEqual(expect.arrayContaining(["border-s", "self-stretch", "border-border"]))
    expect(separatorVariants({ orientation: "vertical" }).split(" ")).not.toContain("border-l")
  })

  test("a label sits between two lines in one row, read where it stands", () => {
    const out = html(<Separator label="or" />)
    expect(out).toMatch(/^<div data-slot="separator" data-orientation="horizontal" role="none" class="[^"]*">/)
    expect(out.match(/data-slot="separator-line"/g)).toHaveLength(2)
    expect(out).toContain(`<span data-slot="separator-label" class="${separatorLabelClassName}">or</span>`)
    expect(out).not.toContain("aria-hidden")
  })

  test("className replaces a conflicting class instead of stacking", () => {
    const classes = html(<Separator className="w-1/2" />).match(/class="([^"]*)"/)![1].split(" ")
    expect(classes).toContain("w-1/2")
    expect(classes).not.toContain("w-full")
  })
})

describe("Separator matches components/separator.spec.json", () => {
  test.each(orientations)("orientation=%s applies every bound token", (orientation) => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(separatorVariants({ orientation }).split(/\s+/)),
      wrapper: new Set(separatorWrapperClassName.split(" ")),
      line: new Set(separatorLineClassName.split(" ")),
      label: new Set(separatorLabelClassName.split(" ")),
    }
    const missing = bindingsFor(separatorSpec, { orientation })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })
})

// Type check only (tsc): only a horizontal line takes a label.
export function SeparatorLabelIsHorizontal() {
  return (
    <>
      {/* @ts-expect-error a vertical separator has no label */}
      <Separator orientation="vertical" label="or" />
      <Separator label="or" />
    </>
  )
}
