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

  test("reads the status after the title, with overridable words", () => {
    const root = dom(
      <Timeline statusLabels={{ success: "xong" }}>
        <TimelineItem status="success" title="Build" />
        <TimelineItem status="danger" title="Deploy" />
        <TimelineItem title="Wait" />
      </Timeline>
    )
    expect(slots(root, "timeline-title").map((t) => t.textContent)).toEqual(["Build, xong", "Deploy, failed", "Wait"])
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
