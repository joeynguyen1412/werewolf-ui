// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/checklist.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Checklist } from "@/registry/werewolf/ui/checklist"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const checklistSpec = spec as ComponentSpec
const items = [
  { id: "profile", label: "Add a profile photo", description: "Helps your team recognize you." },
  { id: "invite", label: "Invite your team", action: <button type="button">Invite</button> },
  { id: "connect", label: "Connect a data source" },
]
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}

describe("Checklist", () => {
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

  test("is a section named by its title, with tasks in a list and a named progress bar", () => {
    const out = dom(<Checklist title="Set up" description="Three tasks." items={items} defaultValue={["profile"]} />)
    const section = out.querySelector("section")!
    const heading = out.querySelector("h3")!
    expect(section.getAttribute("aria-labelledby")).toBe(heading.id)
    expect(heading.textContent).toBe("Set up")
    expect(out.querySelectorAll("ul > li")).toHaveLength(3)
    const bar = out.querySelector('[role="progressbar"]')!
    expect(bar.getAttribute("aria-valuenow")).toBe("1")
    expect(bar.getAttribute("aria-valuemax")).toBe("3")
    expect(out.querySelector(`#${bar.getAttribute("aria-labelledby")}`)?.textContent).toBe("1 of 3 done")
  })

  test("each checkbox is named by its label and described by its description", () => {
    const out = dom(<Checklist title="Set up" items={items} />)
    const box = out.querySelector('[role="checkbox"]')!
    expect(out.querySelector(`label[for="${box.id}"]`)?.textContent).toBe("Add a profile photo")
    expect(out.querySelector(`#${box.getAttribute("aria-describedby")}`)?.textContent).toBe("Helps your team recognize you.")
  })

  test("ticking a task updates the progress and reports ids in item order", async () => {
    const changes: string[][] = []
    await act(async () => root.render(<Checklist title="Set up" items={items} defaultValue={["connect"]} onValueChange={(v) => changes.push(v)} />))
    const boxes = container.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')
    await act(async () => boxes[0].click())
    expect(changes).toEqual([["profile", "connect"]])
    expect(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("2")
    expect(container.querySelectorAll('[data-completed="true"][data-slot="checklist-item"]')).toHaveLength(2)
  })

  test("a controlled checklist follows value only", async () => {
    const changes: string[][] = []
    await act(async () => root.render(<Checklist title="Set up" items={items} value={[]} onValueChange={(v) => changes.push(v)} />))
    await act(async () => container.querySelector<HTMLButtonElement>('[role="checkbox"]')!.click())
    expect(changes).toEqual([["profile"]])
    expect(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("0")
  })

  test("the action shows only while the task is open", () => {
    const open = dom(<Checklist title="Set up" items={items} />)
    expect(open.querySelector('[data-slot="checklist-action"]')?.textContent).toBe("Invite")
    const done = dom(<Checklist title="Set up" items={items} defaultValue={["invite"]} />)
    expect(done.querySelector('[data-slot="checklist-action"]')).toBeNull()
  })

  test("read only shows status icons and states each task in words", () => {
    const out = dom(<Checklist readOnly title="Set up" items={items} value={["profile"]} labels={{ done: "đã xong", notDone: "chưa xong" }} />)
    expect(out.querySelector('[role="checkbox"]')).toBeNull()
    const labels = [...out.querySelectorAll('[data-slot="checklist-label"]')].map((label) => label.textContent)
    expect(labels).toEqual(["Add a profile photo, đã xong", "Invite your team, chưa xong", "Connect a data source, chưa xong"])
    for (const svg of out.querySelectorAll('[data-slot="checklist-control"] svg')) expect(svg.getAttribute("aria-hidden")).toBe("true")
  })

  test("showProgress false drops the bar and headingLevel sets the heading", () => {
    const out = dom(<Checklist title="Before launch" headingLevel={2} showProgress={false} items={items} progressText={(d, t) => `${d}/${t}`} />)
    expect(out.querySelector('[role="progressbar"]')).toBeNull()
    expect(out.querySelector("h2")?.textContent).toBe("Before launch")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<Checklist readOnly title="Set up" description="Three tasks." items={items} value={["profile"]} />)
    const slots: Record<string, string> = {
      root: "checklist",
      header: "checklist-header",
      title: "checklist-title",
      description: "checklist-description",
      item: "checklist-item",
      icon: "checklist-control",
      label: "checklist-label",
      itemDescription: "checklist-item-description",
    }
    for (const binding of bindingsFor(checklistSpec, {})) {
      const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="checklist"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview code declares the tasks it reads", () => {
    const defaults = defaultValues(controlsFor(checklistSpec))
    const code = previewCode(previewTree(checklistSpec, { ...defaults, actions: true, readOnly: true }))
    expect(code).toContain('import { Button } from "@/components/ui/button"')
    expect(code).toContain("const setupTaskActions = [")
    expect(code).toContain('action: <Button size="sm" variant="secondary">Upload</Button>')
    expect(code).toContain('const setupDone = ["profile"]')
    expect(code).toContain("value={setupDone}")
    const vi = previewCode(previewTree(checklistSpec, defaults, "vi"), "vi")
    expect(vi).toContain("const progressTextVi = (done: number, total: number) => `Đã xong ${done}/${total}`")
    expect(vi).toContain("defaultValue={setupDone}")
  })
})

describe("Checklist sample data", () => {
  test("a Vietnamese page translates the text of each task's action button", async () => {
    const { localizeData } = await import("@/lib/dictionaries/samples")
    type Task = { action: React.ReactElement<{ children: string }> }
    const english = (exampleHandlers as unknown as Record<string, Task[]>).setupTaskActions
    const tasks = localizeData(english, "vi")
    expect(tasks[0].action.props.children).toBe("Tải lên")
    expect(english[0].action.props.children).toBe("Upload")
  })
})
