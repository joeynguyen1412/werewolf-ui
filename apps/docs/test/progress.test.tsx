// Markup and token bindings. Checklist: WAI-ARIA progressbar role (name, valuenow, valuemin, valuemax, valuetext).
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/progress.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Progress,
  progressArcClassName,
  progressHeaderClassName,
  progressIndicatorClassName,
  progressLabelClassName,
  progressTrackClassName,
  progressValueClassName,
  progressVariants,
  progressWrapperClassName,
} from "@/registry/werewolf/ui/progress"

const progressSpec = spec as ComponentSpec
type Size = "sm" | "md"
const sizes = progressSpec.props.size.values as Size[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const bar = (markup: string) =>
  markup.match(/<div role="progressbar"[^>]*>/)![0]
const attr = (tag: string, name: string) =>
  tag.match(new RegExp(` ${name}="([^"]*)"`))?.[1]

function ringInset(semicircle: boolean) {
  const length = (semicircle ? Math.PI : 2 * Math.PI) * 50
  return ((12 / 2 + 4 / 2) / length) * 100
}

const round3 = (n: number) => Math.round(n * 1000) / 1000

describe("Progress markup", () => {
  test("a progressbar with its value, range and the percentage as value text", () => {
    const tag = bar(html(<Progress aria-label="Upload" value={40} />))
    expect(attr(tag, "aria-valuenow")).toBe("40")
    expect(attr(tag, "aria-valuemin")).toBe("0")
    expect(attr(tag, "aria-valuemax")).toBe("100")
    expect(attr(tag, "aria-valuetext")).toBe("40%")
    expect(attr(tag, "data-state")).toBe("loading")
  })

  test("the accent track is as wide as the share that is done, and the gray track starts 4px after it", () => {
    const out = html(<Progress aria-label="Import" value={3} max={12} />)
    expect(out).toContain('style="--progress:25%"')
    expect(out).toContain("w-(--progress)")
    expect(out).toContain("start-[calc(var(--progress)_+_var(--spacing-xs))]")
    expect(out).toContain(
      "w-[max(0px,calc(100%_-_var(--progress)_-_var(--spacing-xs)))]",
    )
    expect(out).not.toContain("progress-stop")
  })

  test("values outside 0 to max are clamped", () => {
    const over = bar(html(<Progress aria-label="Upload" value={140} />))
    expect([
      attr(over, "aria-valuenow"),
      attr(over, "aria-valuetext"),
      attr(over, "data-state"),
    ]).toEqual(["100", "100%", "complete"])
    const under = bar(html(<Progress aria-label="Upload" value={-5} />))
    expect([
      attr(under, "aria-valuenow"),
      attr(under, "aria-valuetext"),
    ]).toEqual(["0", "0%"])
  })

  test("no value, or null, is indeterminate: no value, a third in the middle, gray 4px away on both sides", () => {
    for (const out of [
      html(<Progress aria-label="Export" />),
      html(<Progress aria-label="Export" value={null} />),
    ]) {
      const tag = bar(out)
      expect(attr(tag, "aria-valuenow")).toBeUndefined()
      expect(attr(tag, "aria-valuetext")).toBeUndefined()
      expect(attr(tag, "data-state")).toBe("indeterminate")
      expect(out).not.toContain("--progress:")
      expect(out).toContain("start-[calc(100%_/_3)]")
      expect(out).toContain("w-[calc(100%_/_3)]")
      expect(out).toContain("w-[calc(100%_/_3_-_var(--spacing-xs))]")
      expect(out).toContain("start-[calc(200%_/_3_+_var(--spacing-xs))]")
      expect(out.match(/data-slot="progress-track"/g)).toHaveLength(2)
    }
  })

  test("label sits above the track and names it; the visible percentage is hidden from screen readers", () => {
    const out = html(
      <Progress label="Uploading report.pdf" value={40} showValue />,
    )
    const labelId = out.match(
      /<span data-slot="progress-label" id="([^"]+)"/,
    )![1]
    expect(out).toMatch(/^<div data-slot="progress-wrapper"/)
    expect(attr(bar(out), "aria-labelledby")).toBe(labelId)
    expect(out).toContain(
      '<span data-slot="progress-value" aria-hidden="true"',
    )
    expect(out).toContain(">40%</span>")
  })

  test("without label or showValue the track is the root and takes className", () => {
    const out = html(
      <Progress aria-label="Sync" value={10} className="max-w-sm" />,
    )
    expect(out).toMatch(/^<div role="progressbar"/)
    expect(attr(bar(out), "class")!.split(" ")).toContain("max-w-sm")
  })

  test("the fill grows and pulses only when the user allows motion", () => {
    const classes = progressIndicatorClassName.split(" ")
    expect(classes).toEqual(
      expect.arrayContaining([
        "motion-safe:transition-[width,inset-inline-start]",
        "data-[state=indeterminate]:motion-safe:animate-pulse",
      ]),
    )
    expect(
      classes.filter(
        (c) => c.startsWith("transition") || c.startsWith("animate-"),
      ),
    ).toEqual([])
    expect(
      progressTrackClassName
        .split(" ")
        .filter((c) => c.startsWith("transition") || c.startsWith("animate-")),
    ).toEqual([])
  })

  test("the bar track and its fill are flat fills", () => {
    expect(progressTrackClassName.split(" ")).not.toContain("shadow-inset")
    expect(progressIndicatorClassName.split(" ")).not.toContain("shadow-inset")
    expect(progressArcClassName.split(" ")).not.toContain("shadow-inset")
  })

  test("the remainder is its own hatched track with a 1px border, not the sunken fill", () => {
    expect(progressTrackClassName.split(" ")).toContain("hatch")
    expect(progressTrackClassName.split(" ")).toContain("border-border")
    expect(progressTrackClassName.split(" ")).toContain("bg-background-raised")
    expect(progressTrackClassName.split(" ")).toContain("rounded-full")
    expect(progressTrackClassName.split(" ")).not.toContain(
      "bg-background-sunken",
    )
    expect(progressVariants().split(" ")).not.toContain("bg-background-gray")
  })

  test("the bar is 12px at both sizes, with no stop dot", () => {
    for (const size of sizes) {
      const classes = progressVariants({ size }).split(" ")
      expect(classes, size).toContain("h-3")
      expect(
        classes.filter((c) => c === "h-1" || c === "h-2"),
        size,
      ).toEqual([])
    }
    const out = html(<Progress aria-label="Upload" value={40} />)
    expect(out).not.toContain("progress-stop")
    expect(out).toContain('data-slot="progress-track"')
    expect(out).toContain('data-slot="progress-indicator"')
  })

  test("at 0% only the gray track shows, and at 100% only the accent", () => {
    const empty = html(<Progress aria-label="Upload" value={0} />)
    expect(empty).not.toContain('data-slot="progress-indicator"')
    expect(empty).toContain('data-slot="progress-track"')
    expect(empty).not.toContain("spacing-xs")
    const full = html(<Progress aria-label="Upload" value={100} />)
    expect(full).not.toContain('data-slot="progress-track"')
    expect(full).toContain('data-slot="progress-indicator"')
    expect(full).not.toContain("spacing-xs")
  })

  test("a circle keeps the gray arc 4px from the accent, and draws no accent at 0%", () => {
    const out = html(
      <Progress
        variant="circle"
        aria-label="Storage used"
        value={40}
        showValue
      />,
    )
    const inset = ringInset(false)
    expect(out).toContain('data-variant="circle"')
    expect(out).toContain(">40%</span>")
    expect(out).not.toContain("progress-stop")
    expect(round3((16 / (2 * Math.PI * 50)) * 100)).toBe(round3(inset * 2))
    expect(out).toContain(`stroke-dasharray="${round3(40 - inset * 2)} 100"`)
    expect(out).toContain(`stroke-dashoffset="${round3(-inset)}"`)
    expect(out).toContain(
      `stroke-dasharray="${round3(100 - 40 - inset * 2)} 100"`,
    )
    expect(out).toContain(`stroke-dashoffset="${round3(-(40 + inset))}"`)
    expect(
      html(<Progress variant="circle" aria-label="Storage used" value={0} />),
    ).not.toContain('data-slot="progress-indicator"')
    expect(
      html(<Progress variant="circle" aria-label="Storage used" value={100} />),
    ).not.toContain('data-slot="progress-track"')
  })

  test("a half circle keeps a 4px gap and no stop, and a label keeps the ring as wide as itself", () => {
    const out = html(
      <Progress
        variant="semicircle"
        label="Storage used"
        value={72}
        showValue
        className="max-w-sm"
      />,
    )
    const inset = ringInset(true)
    expect(out).toMatch(
      /^<div data-slot="progress-wrapper" class="[^"]*\bw-fit\b/,
    )
    expect(out.match(/role="progressbar"/g)).toHaveLength(1)
    expect(attr(bar(out), "class")).not.toContain("max-w-sm")
    expect(out).not.toContain("progress-stop")
    expect(out).toContain(`stroke-dasharray="${round3(72 - inset)} 100"`)
    expect(out).toContain(`stroke-dashoffset="${round3(-(72 + inset))}"`)
    const value = out.match(/<span data-slot="progress-value"[^>]*>/)![0]
    expect(value).toContain("bottom-0")
    expect(value).not.toContain("top-1/2")
  })

  test("an unknown circle is a short arc between two gray arcs, with no value", () => {
    const out = html(<Progress variant="circle" aria-label="Export" />)
    const tag = bar(out)
    const inset = ringInset(false)
    const lead = 100 / 3
    const dash = round3(lead - inset)
    const gap = round3(lead + inset * 2)
    expect(attr(tag, "aria-valuenow")).toBeUndefined()
    expect(out).toContain(`stroke-dasharray="${dash} ${gap} ${dash} 100"`)
    expect(out).toContain(`stroke-dasharray="${round3(lead - inset * 2)} 100"`)
    expect(out).toContain(`stroke-dashoffset="${round3(-(lead + inset))}"`)
  })
})

describe("Progress matches components/progress.spec.json", () => {
  const byPart = (variant: "bar" | "circle" | "semicircle", size?: Size) => {
    const parts: Record<string, Set<string>> = {
      indicator: new Set(
        (variant === "bar"
          ? progressIndicatorClassName
          : progressArcClassName
        ).split(" "),
      ),
      wrapper: new Set(progressWrapperClassName.split(" ")),
      header: new Set(progressHeaderClassName.split(" ")),
      label: new Set(progressLabelClassName.split(" ")),
      value: new Set(progressValueClassName.split(" ")),
    }
    // Native keeps the soft gray track until the hatch is ported; the web remainder is the hatch on a raised base.
    parts.track = new Set([...progressTrackClassName.split(" "), "bg-background-gray"])
    if (variant === "bar") {
      parts.root = new Set(progressVariants({ size }).split(" "))
    }
    return parts
  }

  test.each(sizes)("size=%s applies every bound token", (size) => {
    const parts = byPart("bar", size)
    const missing = bindingsFor(progressSpec, { size })
      .filter((b) => !parts[b.part]?.has(b.className))
      .map(
        (b) =>
          `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`,
      )
    expect(missing).toEqual([])
  })

  test.each(["circle", "semicircle"] as const)(
    "variant=%s applies every bound token",
    (variant) => {
      const parts = byPart(variant)
      const missing = bindingsFor(progressSpec, { variant })
        .filter((b) => !parts[b.part]?.has(b.className))
        .map(
          (b) =>
            `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`,
        )
      expect(missing).toEqual([])
    },
  )

  test("every example renders a named progressbar, and a bar example is held to 256px", () => {
    for (const example of progressSpec.examples) {
      const shaped =
        example.code.includes('variant="circle"') ||
        example.code.includes('variant="semicircle"')
      expect(
        example.code.includes('className="w-64 max-w-full"'),
        example.title,
      ).toBe(!shaped)
      const out = renderToStaticMarkup(
        <>
          {renderJsx(parseJsx(example.code), { components: scopeComponents })}
        </>,
      )
      const tag = bar(out)
      const labelledBy = attr(tag, "aria-labelledby")
      expect(
        !!attr(tag, "aria-label") ||
          (!!labelledBy && out.includes(`id="${labelledBy}"`)),
        example.title,
      ).toBe(true)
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
