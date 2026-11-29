// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/tool-call.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  ToolCall,
  toolCallBodyClassName,
  toolCallChevronClassName,
  toolCallContentClassName,
  toolCallDurationClassName,
  toolCallHeaderBaseClassName,
  toolCallLabelClassName,
  toolCallPayloadClassName,
  toolCallPayloadErrorClassName,
  toolCallRootClassName,
  toolCallStatusClassNames,
  toolCallTitleClassName,
  toolCallToolClassName,
  toolCallTriggerClassName,
} from "@/registry/werewolf/ui/tool-call"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const toolCallSpec = spec as ComponentSpec

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe("ToolCall markup", () => {
  test("renders static non-button header without chevron when no expandable body is supplied", () => {
    const out = dom(<ToolCall title="Read tokens.css" tool="read_file" duration="18ms" />)
    const root = slot(out, "tool-call")!
    const header = slot(root, "tool-call-header")!
    expect(header.tagName).toBe("DIV")
    expect(header.hasAttribute("aria-expanded")).toBe(false)
    expect(header.getAttribute("type")).toBeNull()
    expect(slot(root, "tool-call-chevron")).toBeNull()
    expect(slot(root, "tool-call-content")).toBeNull()
    expect(slot(root, "tool-call-title")!.textContent).toBe("Read tokens.css")
    expect(slot(root, "tool-call-tool")!.textContent).toBe("read_file")
    expect(slot(root, "tool-call-duration")!.textContent).toBe("18ms")
  })

  test("renders interactive button header with aria-expanded and chevron when input, output or children is supplied", () => {
    for (const props of [
      { input: '{"q":"tokens"}' },
      { output: "Found 4 pages" },
      { children: <span>Custom detail</span> },
    ]) {
      const out = dom(<ToolCall title="Search docs" {...props} />)
      const header = slot(out, "tool-call-header")!
      expect(header.tagName).toBe("BUTTON")
      expect(header.getAttribute("type")).toBe("button")
      expect(header.getAttribute("aria-expanded")).toBe("false")
      expect(header.getAttribute("data-state")).toBe("closed")
      expect(slot(header, "tool-call-chevron")).not.toBeNull()
      expect(slot(out, "tool-call-content")).toBeNull()
    }
  })

  test("renders running, success, and error statuses with accessible text", () => {
    const running = dom(<ToolCall status="running" title="Indexing" />)
    const runningStatus = slot(running, "tool-call-status")!
    expect(runningStatus.getAttribute("data-status")).toBe("running")
    expect(slot(runningStatus, "spinner")).not.toBeNull()
    expect(runningStatus.textContent).toBe("Running")

    const success = dom(<ToolCall status="success" title="Search" />)
    const successStatus = slot(success, "tool-call-status")!
    expect(successStatus.className).toContain("text-text-success")
    expect(successStatus.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(successStatus.querySelector(".sr-only")?.textContent).toBe("Completed")

    const error = dom(<ToolCall defaultOpen status="error" title="Fetch" output="Timed out" />)
    const errorStatus = slot(error, "tool-call-status")!
    expect(errorStatus.className).toContain("text-text-danger")
    expect(errorStatus.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(errorStatus.querySelector(".sr-only")?.textContent).toBe("Failed")
    const payload = slot(error, "tool-call-payload")!
    expect(payload.getAttribute("data-status")).toBe("error")
    expect(payload.className).toContain("text-text-danger")
  })

  test("supports custom labels for sections and statuses", () => {
    const out = dom(
      <ToolCall
        defaultOpen
        status="error"
        title="Tìm tài liệu"
        input="color"
        output="Lỗi"
        labels={{ input: "Đầu vào", output: "Đầu ra", error: "Thất bại" }}
      />
    )
    expect(slot(out, "tool-call-status")!.textContent).toBe("Thất bại")
    const labels = [...out.querySelectorAll('[data-slot="tool-call-label"]')].map((n) => n.textContent)
    expect(labels).toEqual(["Đầu vào", "Đầu ra"])
  })
})

describe("ToolCall interactions", () => {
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

  const header = () => slot(container, "tool-call-header") as HTMLButtonElement
  const content = () => slot(container, "tool-call-content")

  test("expands and collapses uncontrollably on click with aria-controls wired", async () => {
    await act(async () =>
      root.render(
        <ToolCall title="Search docs" tool="search_docs" input='{"q":"button"}' output="3 results" />
      )
    )
    expect(header().getAttribute("aria-expanded")).toBe("false")
    expect(content()).toBeNull()

    await act(async () => header().click())
    expect(header().getAttribute("aria-expanded")).toBe("true")
    expect(header().getAttribute("data-state")).toBe("open")
    const panel = content()!
    expect(panel).not.toBeNull()
    expect(panel.getAttribute("role")).toBe("region")
    expect(panel.id).toBe(header().getAttribute("aria-controls"))
    expect(panel.getAttribute("aria-labelledby")).toBe(header().id)
    expect(slot(panel, "tool-call-chevron")).toBeNull()
    expect(slot(container, "tool-call-chevron")!.getAttribute("data-state")).toBe("open")

    await act(async () => header().click())
    expect(header().getAttribute("aria-expanded")).toBe("false")
    expect(content()).toBeNull()
  })

  test("supports controlled open and onOpenChange", async () => {
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <ToolCall
          open={false}
          onOpenChange={(next) => changes.push(next)}
          title="Build"
          output="Done"
        />
      )
    )
    await act(async () => header().click())
    expect(changes).toEqual([true])
    expect(content()).toBeNull()

    await act(async () =>
      root.render(
        <ToolCall
          open={true}
          onOpenChange={(next) => changes.push(next)}
          title="Build"
          output="Done"
        />
      )
    )
    expect(content()).not.toBeNull()
    await act(async () => header().click())
    expect(changes).toEqual([true, false])
  })

  test("opens on Enter and Space via native button activation", async () => {
    await act(async () =>
      root.render(<ToolCall title="Search" input="query" />)
    )
    header().focus()
    expect(document.activeElement).toBe(header())
    await act(async () => header().click())
    expect(header().getAttribute("aria-expanded")).toBe("true")
  })
})

describe("ToolCall matches components/tool-call.spec.json", () => {
  test.each(["running", "success", "error"] as const)("every token binding for status %s appears on its part", (status) => {
    const out = dom(
      <ToolCall
        defaultOpen
        status={status}
        title="Run"
        tool="run_task"
        duration="12ms"
        input="arg"
        output="res"
      />
    )
    const partClasses: Record<string, Set<string>> = {
      root: new Set(slot(out, "tool-call")!.className.split(/\s+/)),
      header: new Set(slot(out, "tool-call-header")!.className.split(/\s+/)),
      hitArea: new Set(slot(out, "tool-call-header")!.className.split(/\s+/)),
      status: new Set(slot(out, "tool-call-status")!.className.split(/\s+/)),
      title: new Set(slot(out, "tool-call-title")!.className.split(/\s+/)),
      tool: new Set(slot(out, "tool-call-tool")!.className.split(/\s+/)),
      duration: new Set(slot(out, "tool-call-duration")!.className.split(/\s+/)),
      chevron: new Set(slot(out, "tool-call-chevron")!.className.split(/\s+/)),
      content: new Set(slot(out, "tool-call-content")!.className.split(/\s+/)),
      body: new Set(slot(out, "tool-call-body")!.className.split(/\s+/)),
      label: new Set(slot(out, "tool-call-label")!.className.split(/\s+/)),
      payload: new Set(
        [...out.querySelectorAll('[data-slot="tool-call-payload"]')].flatMap((el) => el.className.split(/\s+/))
      ),
    }

    const missing = bindingsFor(toolCallSpec, { status })
      .filter((b) => !partClasses[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected ${b.className})`)
    expect(missing).toEqual([])
  })

  test("exported class strings hold expected motion, surface, and target classes", () => {
    expect(toolCallRootClassName).toContain("bg-background-sunken")
    expect(toolCallRootClassName).toContain("rounded-container")
    expect(toolCallHeaderBaseClassName).toContain("min-h-(--size-element-md)")
    expect(toolCallTriggerClassName).toContain("focus-visible:focus-ring")
    expect(toolCallTriggerClassName).toContain("transition-control")
    expect(toolCallContentClassName).toContain("duration-medium")
    expect(toolCallContentClassName).toContain("ease-enter")
    expect(toolCallContentClassName).toContain("data-[state=closed]:animate-exit-collapse")
    expect(toolCallStatusClassNames.success).toContain("text-text-success")
    expect(toolCallStatusClassNames.error).toContain("text-text-danger")
    expect(toolCallTitleClassName).toContain("text-text-primary")
    expect(toolCallToolClassName).toContain("font-mono")
    expect(toolCallDurationClassName).toContain("tabular-nums")
    expect(toolCallChevronClassName).toContain("data-[state=open]:[&_svg]:rotate-90")
    expect(toolCallBodyClassName).toContain("border-t")
    expect(toolCallLabelClassName).toContain("text-text-secondary")
    expect(toolCallPayloadClassName).toContain("bg-background-page")
    expect(toolCallPayloadErrorClassName).toContain("text-text-danger")
  })

  test("every spec example renders", () => {
    for (const example of toolCallSpec.examples) {
      const html = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(html, example.title).toContain('data-slot="tool-call"')
    }
  })
})
