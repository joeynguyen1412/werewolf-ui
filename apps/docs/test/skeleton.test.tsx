// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test, vi } from "vitest"

import spec from "../../../components/skeleton.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { act } from "react"
import { createRoot } from "react-dom/client"
import {
  Skeleton,
  SkeletonGroup,
  skeletonGroupClassName,
  skeletonLastLineClassName,
  skeletonLinesClassName,
  skeletonVariants,
  useSkeletonDelay,
} from "@/registry/werewolf/ui/skeleton"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const skeletonSpec = spec as ComponentSpec
type Shape = "text" | "circular" | "rectangular" | "control"
const shapes = skeletonSpec.props.shape.values as Shape[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe("Skeleton markup", () => {
  test("an empty block hidden from screen readers, text by default", () => {
    expect(html(<Skeleton />)).toMatch(/^<div data-slot="skeleton" data-shape="text" aria-hidden="true" class="[^"]+"><\/div>$/)
  })

  test("the soft gray fill, not the sunken one: on the dark page sunken barely shows", () => {
    for (const shape of shapes) {
      const classes = skeletonVariants({ shape }).split(" ")
      expect(classes.some((c) => c.endsWith("bg-background-gray")), shape).toBe(true)
      expect(classes.some((c) => c.includes("background-sunken")), shape).toBe(false)
    }
  })

  test("it pulses only when the user allows motion, on the pulse timed by duration-loop", () => {
    const classes = skeletonVariants().split(" ")
    expect(classes).toContain("motion-safe:animate-pulse")
    expect(classes.filter((c) => c.startsWith("animate-"))).toEqual([])
  })

  test("a text line is one line of its own font size tall, with a 1em bar in the middle", () => {
    const classes = skeletonVariants({ shape: "text" }).split(" ")
    expect(classes).toEqual(expect.arrayContaining(["h-lh", "w-full", "before:h-[1em]", "before:bg-background-gray", "before:rounded-inner"]))
    expect(classes).not.toContain("bg-background-gray")
  })

  test("each shape has a size of its own, so it shows with no className", () => {
    expect(skeletonVariants({ shape: "circular" }).split(" ")).toContain("size-8")
    expect(skeletonVariants({ shape: "rectangular" }).split(" ")).toEqual(expect.arrayContaining(["aspect-video", "w-full", "rounded-container"]))
    expect(skeletonVariants({ shape: "control" }).split(" ")).toEqual(expect.arrayContaining(["h-element-md", "w-full", "rounded-element"]))
  })

  test("size follows Avatar for circular and the element heights for control", () => {
    const sizes = ["sm", "md", "lg", "xl"] as const
    expect(skeletonSpec.props.size.values).toEqual([...sizes])
    // Avatar has no xl, so an xl circle is the lg one.
    expect(sizes.map((size) => skeletonVariants({ shape: "circular", size }).split(" ").find((c) => c.startsWith("size-")))).toEqual(["size-6", "size-8", "size-10", "size-10"])
    expect(sizes.map((size) => skeletonVariants({ shape: "control", size }).split(" ").find((c) => c.startsWith("h-")))).toEqual(["h-element-sm", "h-element-md", "h-element-lg", "h-element-xl"])
    expect(html(<Skeleton shape="control" size="lg" />)).toContain('data-size="lg"')
    expect(html(<Skeleton />)).not.toContain("data-size")
  })

  test("width and height go to the inline style for runtime values, and keep any style passed in", () => {
    expect(html(<Skeleton width={120} height="2rem" style={{ opacity: 0.5 }} />)).toContain('style="width:120px;height:2rem;opacity:0.5"')
    expect(html(<Skeleton />)).not.toContain("style=")
  })

  test("lines draws a column of text lines, the last one shorter; className and width go on the column", () => {
    const out = html(<Skeleton lines={3} width="16rem" height={10} className="text-sm" />)
    expect(out).toMatch(/^<div data-slot="skeleton-lines" aria-hidden="true" class="[^"]*\btext-sm\b[^"]*" style="width:16rem">/)
    // No gap: the lines sit at the line height of real text, so the column is as tall as the paragraph.
    expect(skeletonLinesClassName.split(" ").some((c) => c.startsWith("gap-"))).toBe(false)
    const lines = [...out.matchAll(/<div data-slot="skeleton" data-shape="text" class="([^"]*)" style="height:10px">/g)].map((m) => m[1])
    expect(lines).toHaveLength(3)
    expect(lines.map((c) => c.split(" ").includes(skeletonLastLineClassName))).toEqual([false, false, true])
    expect(lines[2].split(" ")).not.toContain("w-full")
  })

  test("lines only applies to text", () => {
    expect(html(<Skeleton shape="circular" lines={3} />)).not.toContain("skeleton-lines")
  })

  test("className replaces the default width", () => {
    const classes = html(<Skeleton className="w-2/3" />).match(/class="([^"]*)"/)![1].split(" ")
    expect(classes).toContain("w-2/3")
    expect(classes).not.toContain("w-full")
  })
})

describe("Skeleton matches components/skeleton.spec.json", () => {
  test.each(shapes.flatMap((shape) => (["sm", "md", "lg", "xl"] as const).map((size) => [shape, size] as const)))("shape=%s size=%s applies every bound token", (shape, size) => {
    const byPart: Record<string, Set<string>> = {
      root: new Set(skeletonVariants({ shape, size }).split(/\s+/)),
      bar: new Set(skeletonVariants({ shape, size }).split(/\s+/)),
      lines: new Set(skeletonLinesClassName.split(" ")),
    }
    const missing = bindingsFor(skeletonSpec, { shape, size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example wraps the region that loads in SkeletonGroup (aria-busy and a polite status)", () => {
    for (const example of skeletonSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      expect(out, example.title).toMatch(/^<span data-slot="skeleton-group-status" role="status" aria-live="polite" class="sr-only">[^<]+<\/span><div data-slot="skeleton-group" aria-busy="true"/)
    }
  })
})

describe("SkeletonGroup", () => {
  test("marks the region busy and reads label in a polite status next to it, not inside it", () => {
    const out = html(<SkeletonGroup label="Loading comments"><Skeleton /></SkeletonGroup>)
    expect(out).toBe(
      `<span data-slot="skeleton-group-status" role="status" aria-live="polite" class="sr-only">Loading comments</span><div data-slot="skeleton-group" aria-busy="true" class="${skeletonGroupClassName}">${html(<Skeleton />)}</div>`
    )
    expect(html(<SkeletonGroup />)).toContain(">Loading</span>")
  })
})

describe("useSkeletonDelay", () => {
  function Probe({ loading }: { loading: boolean }) {
    return <span>{useSkeletonDelay(loading) ? "skeleton" : "content"}</span>
  }
  const setup = () => {
    const el = document.createElement("div")
    const root = createRoot(el)
    const render = (loading: boolean) => act(() => root.render(<Probe loading={loading} />))
    return { el, render, unmount: () => act(() => root.unmount()) }
  }

  test("a load under 150ms never shows the skeleton", async () => {
    vi.useFakeTimers()
    const { el, render, unmount } = setup()
    render(true)
    await act(() => vi.advanceTimersByTimeAsync(140))
    render(false)
    await act(() => vi.advanceTimersByTimeAsync(500))
    expect(el.textContent).toBe("content")
    unmount()
    vi.useRealTimers()
  })

  test("a slow load shows it after 150ms and keeps it at least 300ms", async () => {
    vi.useFakeTimers()
    const { el, render, unmount } = setup()
    render(true)
    await act(() => vi.advanceTimersByTimeAsync(150))
    expect(el.textContent).toBe("skeleton")
    await act(() => vi.advanceTimersByTimeAsync(50))
    render(false)
    await act(() => vi.advanceTimersByTimeAsync(200))
    expect(el.textContent).toBe("skeleton")
    await act(() => vi.advanceTimersByTimeAsync(60))
    expect(el.textContent).toBe("content")
    unmount()
    vi.useRealTimers()
  })
})
