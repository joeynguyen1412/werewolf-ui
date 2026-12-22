// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { pressKey } from "./helpers/keyboard"
import spec from "../../../components/tree.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Tree, TreeItem, checkState, collectTree, toggleChecked, visibleValues } from "@/registry/werewolf/ui/tree"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const treeSpec = spec as ComponentSpec

const items = (
  <>
    <TreeItem value="src" label="src">
      <TreeItem value="app" label="app.tsx" />
      <TreeItem value="lib" label="lib">
        <TreeItem value="utils" label="utils.ts" />
        <TreeItem value="behaviors" label="behaviors.ts" disabled />
      </TreeItem>
    </TreeItem>
    <TreeItem value="docs" label="docs">
      <TreeItem value="readme" label="readme.md" />
    </TreeItem>
    <TreeItem value="package" label="package.json" trailing="1 KB" />
  </>
)

function tree(props: Partial<React.ComponentProps<typeof Tree>> = {}) {
  return (
    <Tree aria-label="Files" {...props}>
      {items.props.children}
    </Tree>
  )
}

describe("tree model", () => {
  const { nodes, roots } = collectTree(items.props.children)

  test("collectTree reads nesting, depth and sibling positions", () => {
    expect(roots).toEqual(["src", "docs", "package"])
    expect(nodes.get("utils")).toMatchObject({ depth: 2, parent: "lib", position: 0, siblings: 2 })
    expect(nodes.get("lib")!.children).toEqual(["utils", "behaviors"])
  })

  test("visibleValues shows the children of open branches only", () => {
    expect(visibleValues(nodes, roots, new Set())).toEqual(["src", "docs", "package"])
    expect(visibleValues(nodes, roots, new Set(["src", "lib"]))).toEqual(["src", "app", "lib", "utils", "behaviors", "docs", "package"])
    expect(visibleValues(nodes, roots, new Set(["lib"]))).toEqual(["src", "docs", "package"])
  })

  test("checkState and toggleChecked cascade through branches and skip disabled items", () => {
    expect(checkState(nodes, "src", new Set(["app"]))).toBe("mixed")
    const all = toggleChecked(nodes, [], "src")
    expect(all).toEqual(["src", "app", "lib", "utils"])
    expect(checkState(nodes, "src", new Set(all))).toBe(true)
    expect(toggleChecked(nodes, all, "utils")).toEqual(["app"])
    expect(toggleChecked(nodes, ["app"], "utils")).toEqual(["src", "app", "lib", "utils"])
  })
})

describe("Tree", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  const rows = () => [...container.querySelectorAll<HTMLElement>('[role="treeitem"]')]
  const names = () => rows().map((row) => row.querySelector('[data-slot="tree-label"]')!.textContent)
  const row = (name: string) => rows().find((item) => item.querySelector('[data-slot="tree-label"]')!.textContent === name)!

  test("renders flat rows with level, position and expanded state", () => {
    act(() => root.render(tree({ defaultExpanded: ["src"] })))
    const treeRoot = container.querySelector('[role="tree"]')!
    expect(treeRoot.getAttribute("aria-label")).toBe("Files")
    expect(names()).toEqual(["src", "app.tsx", "lib", "docs", "package.json"])
    expect(row("src").getAttribute("aria-expanded")).toBe("true")
    expect(row("lib").getAttribute("aria-expanded")).toBe("false")
    expect(row("app.tsx").hasAttribute("aria-expanded")).toBe(false)
    expect(row("lib")).toMatchObject({ ariaLevel: "2" })
    expect(row("lib").getAttribute("aria-posinset")).toBe("2")
    expect(row("lib").getAttribute("aria-setsize")).toBe("2")
    expect(rows().filter((item) => item.tabIndex === 0)).toHaveLength(1)
  })

  test("Right opens and enters a branch, Left closes it and returns to the parent", async () => {
    const changes: string[][] = []
    act(() => root.render(tree({ onExpandedChange: (next) => changes.push(next) })))
    act(() => row("src").focus())
    await pressKey(row("src"), "ArrowRight")
    expect(names()).toContain("app.tsx")
    await pressKey(row("src"), "ArrowRight")
    expect(document.activeElement).toBe(row("app.tsx"))
    await pressKey(row("app.tsx"), "ArrowLeft")
    expect(document.activeElement).toBe(row("src"))
    await pressKey(row("src"), "ArrowLeft")
    expect(names()).toEqual(["src", "docs", "package.json"])
    expect(changes).toEqual([["src"], []])
  })

  test("Up, Down, Home and End move through visible rows and skip disabled ones", async () => {
    act(() => root.render(tree({ defaultExpanded: ["src", "lib"] })))
    act(() => row("utils.ts").focus())
    await pressKey(row("utils.ts"), "ArrowDown")
    expect(document.activeElement).toBe(row("docs"))
    await pressKey(row("docs"), "End")
    expect(document.activeElement).toBe(row("package.json"))
    await pressKey(row("package.json"), "Home")
    expect(document.activeElement).toBe(row("src"))
    await pressKey(row("src"), "ArrowUp")
    expect(document.activeElement).toBe(row("src"))
    expect(row("behaviors.ts").getAttribute("aria-disabled")).toBe("true")
  })

  test("* opens every sibling branch and typing jumps to a name", async () => {
    act(() => root.render(tree()))
    act(() => row("src").focus())
    await pressKey(row("src"), "*")
    expect(names()).toEqual(["src", "app.tsx", "lib", "docs", "readme.md", "package.json"])
    await pressKey(row("src"), "r")
    expect(document.activeElement).toBe(row("readme.md"))
  })

  test("single selection follows clicks, Space and Enter, and Enter runs onAction", async () => {
    const changes: string[][] = []
    const onAction = vi.fn()
    act(() => root.render(tree({ defaultExpanded: ["src"], onValueChange: (value) => changes.push(value), onAction })))
    act(() => row("app.tsx").click())
    expect(row("app.tsx").getAttribute("aria-selected")).toBe("true")
    expect(row("app.tsx").hasAttribute("data-selected")).toBe(true)
    act(() => row("docs").focus())
    await pressKey(row("docs"), " ")
    await pressKey(row("docs"), "Enter")
    expect(onAction).toHaveBeenCalledWith("docs")
    expect(changes).toEqual([["app"], ["docs"]])
    expect(container.querySelector('[role="tree"]')!.hasAttribute("aria-multiselectable")).toBe(false)
  })

  test("the chevron opens a branch without selecting it", () => {
    const changes: string[][] = []
    act(() => root.render(tree({ onValueChange: (value) => changes.push(value) })))
    act(() => row("src").querySelector<HTMLElement>('[data-slot="tree-toggle"]')!.click())
    expect(names()).toContain("app.tsx")
    expect(changes).toEqual([])
  })

  test("the rows of a branch grow in and shrink away in one wrapper that keeps them owned by the tree", () => {
    act(() => root.render(tree({ defaultExpanded: ["src"] })))
    const group = container.querySelector<HTMLElement>('[data-slot="tree-group"]')!
    expect(group.getAttribute("role")).toBeNull()
    expect(group.dataset.state).toBe("open")
    expect(group.hasAttribute("inert")).toBe(false)
    expect([...group.querySelectorAll('[data-slot="tree-label"]')].map((label) => label.textContent)).toEqual(["app.tsx", "lib"])
    expect(group.className.split(" ")).toEqual(expect.arrayContaining(["overflow-hidden", "data-settled:overflow-visible", "not-data-initial:starting:opacity-0", "motion-safe:not-data-initial:starting:h-0", "data-[state=closed]:animate-exit-collapse"]))
    expect(row("app.tsx").getAttribute("aria-level")).toBe("2")
    // Once the opening transition ends the wrapper stops clipping, so a row's focus ring is not cut off.
    act(() => group.dispatchEvent(new Event("transitionend", { bubbles: true })))
    expect(group.hasAttribute("data-settled")).toBe(true)
    // jsdom runs no animations, so a closed branch leaves at once.
    act(() => row("src").querySelector<HTMLElement>('[data-slot="tree-toggle"]')!.click())
    expect(container.querySelector('[data-slot="tree-group"]')).toBeNull()
    expect(names()).toEqual(["src", "docs", "package.json"])
  })

  test("multiple selection: Shift ranges with clicks and arrows, Ctrl+A selects all", async () => {
    const changes: string[][] = []
    act(() => root.render(tree({ selectionMode: "multiple", defaultExpanded: ["src"], onValueChange: (value) => changes.push(value) })))
    expect(container.querySelector('[role="tree"]')!.getAttribute("aria-multiselectable")).toBe("true")
    act(() => row("app.tsx").click())
    act(() => row("docs").dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })))
    expect(changes.at(-1)).toEqual(["app", "lib", "docs"])
    act(() => row("docs").focus())
    await pressKey(row("docs"), "ArrowDown", { shiftKey: true })
    expect(changes.at(-1)).toEqual(["app", "lib", "docs", "package"])
    await pressKey(row("package.json"), "a", { ctrlKey: true })
    expect(changes.at(-1)).toEqual(["src", "app", "lib", "docs", "package"])
  })

  test("checkboxes cascade and show mixed on a partly checked branch", async () => {
    const changes: string[][] = []
    act(() => root.render(tree({ checkboxes: true, defaultExpanded: ["src", "lib"], onValueChange: (value) => changes.push(value) })))
    expect(row("src").getAttribute("aria-checked")).toBe("false")
    expect(row("src").hasAttribute("aria-selected")).toBe(false)
    act(() => row("utils.ts").click())
    expect(row("lib").getAttribute("aria-checked")).toBe("true")
    expect(row("src").getAttribute("aria-checked")).toBe("mixed")
    expect(row("src").querySelector('[data-slot="tree-checkbox"]')!.getAttribute("data-checked")).toBe("mixed")
    act(() => row("src").focus())
    await pressKey(row("src"), " ")
    expect(row("src").getAttribute("aria-checked")).toBe("true")
    expect(changes.at(-1)).toEqual(["src", "app", "lib", "utils"])
  })

  test("selectionMode none never selects", () => {
    const changes: string[][] = []
    act(() => root.render(tree({ selectionMode: "none", onValueChange: (value) => changes.push(value) })))
    act(() => row("docs").click())
    expect(row("docs").hasAttribute("aria-selected")).toBe(false)
    expect(changes).toEqual([])
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const slots: Record<string, string> = {
      root: "tree",
      treeItem: "tree-item",
      toggle: "tree-toggle",
      checkbox: "tree-checkbox",
      icon: "tree-icon",
      trailing: "tree-trailing",
    }
    for (const size of ["sm", "md"] as const) {
      const out = document.createElement("div")
      out.innerHTML = renderToStaticMarkup(
        <Tree aria-label="Files" size={size} checkboxes defaultExpanded={["src"]}>
          <TreeItem value="src" label="src" icon={<svg />} trailing="2">
            <TreeItem value="app" label="app.tsx" />
          </TreeItem>
        </Tree>
      )
      for (const binding of bindingsFor(treeSpec, { size })) {
        const element = out.querySelector(`[data-slot="${slots[binding.part]}"]`)
        expect(element?.classList.contains(binding.className), `${size} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
      }
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('role="tree"')
      expect(out).not.toContain("undefined")
    })
  }
})
