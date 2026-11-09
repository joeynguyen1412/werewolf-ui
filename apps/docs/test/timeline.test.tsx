// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/timeline.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { Timeline, TimelineItem } from "@/registry/werewolf/ui/timeline"

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const slots = (root: ParentNode, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]

describe("Timeline", () => {
  test("renders an ordered list of list items", () => {
    const root = dom(
      <Timeline>
        <TimelineItem title="One" />
        <TimelineItem title="Two" />
      </Timeline>
    )
    const list = slot(root, "timeline")!
    expect(list.tagName).toBe("OL")
    expect(list.dataset.orientation).toBe("vertical")
    expect(slots(list, "timeline-item").map((li) => li.tagName)).toEqual(["LI", "LI"])
  })

  test("hides the rail from screen readers", () => {
    const root = dom(<Timeline><TimelineItem title="One" /></Timeline>)
    expect(slot(root, "timeline-rail")!.getAttribute("aria-hidden")).toBe("true")
  })

  test("picks the marker from avatar, icon or the dot", () => {
    const root = dom(
      <Timeline>
        <TimelineItem title="Dot" />
        <TimelineItem title="Icon" icon={<svg data-testid="icon" />} />
        <TimelineItem title="Avatar" avatar={<span data-testid="avatar" />} />
      </Timeline>
    )
    expect(slots(root, "timeline-item").map((li) => li.dataset.marker)).toEqual(["dot", "icon", "avatar"])
    expect(root.querySelector("[data-testid=icon]")).not.toBeNull()
    expect(root.querySelector("[data-testid=avatar]")).not.toBeNull()
  })

  test.each([
    ["default", "bg-gray"],
    ["success", "bg-success"],
    ["warning", "bg-warning"],
    ["danger", "bg-danger"],
    ["info", "bg-info"],
  ] as const)("colors the %s dot from its token", (status, className) => {
    const root = dom(<Timeline><TimelineItem status={status} title="Event" /></Timeline>)
    const marker = slot(root, "timeline-marker")!
    expect(marker.firstElementChild!.className).toContain(className)
    expect(slot(root, "timeline-item")!.dataset.status).toBe(status)
  })

  test("uses the soft status fill for an icon marker", () => {
    const root = dom(<Timeline><TimelineItem status="danger" icon={<svg />} title="Deploy" /></Timeline>)
    const circle = slot(root, "timeline-marker")!.firstElementChild!
    expect(circle.className).toContain("bg-background-danger")
    expect(circle.className).toContain("text-text-danger")
  })

  test("reads the status after the title and time, with overridable words", () => {
    const root = dom(
      <Timeline statusLabels={{ success: "xong" }}>
        <TimelineItem status="success" title="Build" time="10:42" />
        <TimelineItem status="danger" title="Deploy" />
        <TimelineItem title="Wait" />
      </Timeline>
    )
    expect(slots(root, "timeline-status").map((t) => t.textContent)).toEqual(["xong", "failed"])
    expect(slots(root, "timeline-status").every((t) => t.className.includes("sr-only"))).toBe(true)
    const first = slots(root, "timeline-body")[0]
    expect(first.textContent).toBe("Build10:42xong")
    expect(slots(root, "timeline-title").map((t) => t.textContent)).toEqual(["Build", "Deploy", "Wait"])
  })

  test("reads the status of an item with only a time", () => {
    const root = dom(<Timeline><TimelineItem status="warning" time="Oct 23" /></Timeline>)
    expect(slot(root, "timeline-title")).toBeNull()
    expect(slot(root, "timeline-status")!.textContent).toBe("needs attention")
  })

  test("vertical keeps the time on the title row: no wrap, the title shrinks, the time does not", () => {
    const root = dom(<Timeline size="sm"><TimelineItem title="A long title that wraps in a narrow column" time="10:42" /></Timeline>)
    const header = slot(root, "timeline-header")!.className.split(" ")
    expect(header).toEqual(expect.arrayContaining(["flex", "flex-nowrap", "items-center"]))
    expect(header).not.toContain("flex-wrap")
    expect(slot(root, "timeline-title")!.className.split(" ")).toEqual(expect.arrayContaining(["min-w-0", "flex-1", "wrap-break-word"]))
    expect(slot(root, "timeline-time")!.className.split(" ")).toEqual(expect.arrayContaining(["shrink-0", "text-text-secondary"]))
  })

  test("horizontal always puts the time under the title, also in a 128px (sm) column", () => {
    const root = dom(<Timeline orientation="horizontal" size="sm"><TimelineItem title="Out for delivery" time="Oct 24" /><TimelineItem title="B" /></Timeline>)
    expect(slot(root, "timeline-item")!.className.split(" ")).toContain("min-w-32")
    const header = slot(root, "timeline-header")!.className.split(" ")
    expect(header).toEqual(expect.arrayContaining(["flex", "flex-col", "gap-y-2xs"]))
    expect(header).not.toContain("flex-wrap")
    const [title, time] = [...slot(root, "timeline-header")!.children]
    expect(title.getAttribute("data-slot")).toBe("timeline-title")
    expect(time.getAttribute("data-slot")).toBe("timeline-time")
  })

  test("the connector is a 1px border-strong line and icons are 16px at every size", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const root = dom(<Timeline size={size}><TimelineItem icon={<svg />} title="A" /><TimelineItem title="B" /></Timeline>)
      expect(slot(root, "timeline-connector")!.className).toContain("border-border-strong")
      expect(slot(root, "timeline-marker")!.innerHTML).toContain("[&amp;_svg]:size-icon-md")
    }
  })

  test("renders time as a time element when dateTime is given", () => {
    const root = dom(
      <Timeline>
        <TimelineItem title="A" time="10:42" dateTime="2026-10-24T10:42" />
        <TimelineItem title="B" time="Yesterday" />
      </Timeline>
    )
    const [a, b] = slots(root, "timeline-time")
    expect(a.tagName).toBe("TIME")
    expect(a.getAttribute("datetime")).toBe("2026-10-24T10:42")
    expect(b.tagName).toBe("SPAN")
  })

  test("marks the current event", () => {
    const root = dom(<Timeline><TimelineItem title="A" /><TimelineItem title="B" current /></Timeline>)
    const [a, b] = slots(root, "timeline-item")
    expect(a.hasAttribute("aria-current")).toBe(false)
    expect(b.getAttribute("aria-current")).toBe("step")
  })

  test("renders description and content only when given", () => {
    const root = dom(
      <Timeline>
        <TimelineItem title="A" description="Detail">
          <button type="button">Retry</button>
        </TimelineItem>
        <TimelineItem title="B" />
      </Timeline>
    )
    const [a, b] = slots(root, "timeline-item")
    expect(slot(a, "timeline-description")!.textContent).toBe("Detail")
    expect(slot(a, "timeline-content")!.querySelector("button")).not.toBeNull()
    expect(slot(b, "timeline-description")).toBeNull()
    expect(slot(b, "timeline-content")).toBeNull()
  })

  test("a horizontal timeline scrolls in a named region with no tab stop until it overflows; vertical has none", () => {
    const root = dom(<Timeline orientation="horizontal" scrollLabel="Đơn hàng"><TimelineItem title="A" /></Timeline>)
    const region = slot(root, "timeline-scroll")!
    expect(region.getAttribute("role")).toBe("region")
    expect(region.hasAttribute("tabindex")).toBe(false)
    expect(region.getAttribute("aria-label")).toBe("Đơn hàng")
    expect(region.className).toContain("overflow-x-auto")
    expect(region.className).toContain("focus-visible:focus-ring")
    expect(region.firstElementChild!.tagName).toBe("OL")
    expect(slot(dom(<Timeline orientation="horizontal"><TimelineItem title="A" /></Timeline>), "timeline-scroll")!.getAttribute("aria-label")).toBe("Timeline")
    expect(slot(dom(<Timeline><TimelineItem title="A" /></Timeline>), "timeline-scroll")).toBeNull()
  })

  test("lays out horizontally", () => {
    const root = dom(<Timeline orientation="horizontal"><TimelineItem title="A" /><TimelineItem title="B" /></Timeline>)
    expect(slot(root, "timeline")!.dataset.orientation).toBe("horizontal")
    expect(slot(root, "timeline")!.className).toContain("flex-row")
    expect(slot(root, "timeline-rail")!.className).toContain("items-center")
  })

  test.each([
    ["sm", "size-6"],
    ["md", "size-8"],
    ["lg", "size-10"],
  ] as const)("sizes the %s marker box", (size, className) => {
    const root = dom(<Timeline size={size}><TimelineItem title="A" /></Timeline>)
    expect(slot(root, "timeline-marker")!.className).toContain(className)
  })

  test("passes list props through", () => {
    const root = dom(<Timeline aria-label="Run" className="mt-md"><TimelineItem title="A" /></Timeline>)
    const list = slot(root, "timeline")!
    expect(list.getAttribute("aria-label")).toBe("Run")
    expect(list.className).toContain("mt-md")
  })

  test("every spec example renders", () => {
    for (const example of spec.examples) {
      const nodes = parseJsx(example.code)
      const html = renderToStaticMarkup(<>{renderJsx(nodes, { components: scopeComponents, values: exampleHandlers })}</>)
      expect(html, example.title).toContain('data-slot="timeline"')
    }
  })
})

describe("Timeline last item", () => {
  test("draws no connector after the last event", () => {
    const root = dom(<Timeline><TimelineItem title="A" /><TimelineItem title="B" /></Timeline>)
    const [a, b] = slots(root, "timeline-item")
    expect(slot(a, "timeline-connector")).not.toBeNull()
    expect(slot(b, "timeline-connector")).toBeNull()
    expect(b.dataset.last).toBe("true")
  })
})
