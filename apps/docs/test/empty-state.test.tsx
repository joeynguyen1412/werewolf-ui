// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { MagnifyingGlassIcon, TrayIcon } from "@phosphor-icons/react/ssr"
import { describe, expect, test } from "vitest"

import spec from "../../../components/empty-state.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Button } from "@/registry/werewolf/ui/button"
import { EmptyState } from "@/registry/werewolf/ui/empty-state"
import { Link } from "@/registry/werewolf/ui/link"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// JSON imports widen literals; the shared schema tests validate this local spec.
const emptyStateSpec = spec as ComponentSpec
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
function sectionFor(node: React.ReactElement): HTMLElement {
  const wrapper = document.createElement("div")
  wrapper.innerHTML = html(node)
  const section = wrapper.querySelector("section")
  if (!section) throw new Error("Expected an empty-state section")
  return section
}

describe("EmptyState", () => {
  test("the required heading names a static section without a card border or live region", () => {
    const section = sectionFor(<EmptyState title="No projects yet" />)
    expect(section.getAttribute("aria-labelledby")).toBe(section.querySelector("h3")?.id)
    expect(section.querySelector("h3")?.textContent).toBe("No projects yet")
    expect(section.hasAttribute("role")).toBe(false)
    expect(section.hasAttribute("aria-live")).toBe(false)
    expect(section.classList.contains("border")).toBe(false)
    expect(section.querySelector('[data-slot="empty-state-icon"]')).toBeNull()
    expect(section.querySelector('[data-slot="empty-state-description"]')).toBeNull()
    expect(section.querySelector('[data-slot="empty-state-actions"]')).toBeNull()
  })

  test("description, decorative icon and actions appear only when supplied", () => {
    const section = sectionFor(<EmptyState title="No matches" description="Try another search." icon={<TrayIcon size={20} weight="regular" />} action={<Link href="#all">View all</Link>} />)
    expect(section.querySelector('[data-slot="empty-state-description"]')?.textContent).toBe("Try another search.")
    expect(section.querySelector('[data-slot="empty-state-icon"]')?.getAttribute("aria-hidden")).toBe("true")
    expect(section.querySelector('[data-slot="empty-state-actions"] a')?.getAttribute("href")).toBe("#all")
  })

  test("the caller can choose an accessible name and dynamic role", () => {
    const named = sectionFor(<EmptyState title="No matches" aria-label="Search results" role="status" />)
    expect(named.getAttribute("aria-label")).toBe("Search results")
    expect(named.hasAttribute("aria-labelledby")).toBe(false)
    expect(named.getAttribute("role")).toBe("status")
    expect(sectionFor(<EmptyState title="No matches" aria-labelledby="results" />).getAttribute("aria-labelledby")).toBe("results")
  })

  test("native attributes, ref and handlers reach the section", () => {
    const container = document.createElement("div")
    const root = createRoot(container)
    const ref = React.createRef<HTMLElement>()
    const clicks: string[] = []
    act(() => root.render(<EmptyState ref={ref} title="No projects" id="projects-empty" className="p-xl" onClick={() => clicks.push("section")} />))
    expect(ref.current).toBe(container.querySelector("section"))
    expect(ref.current?.id).toBe("projects-empty")
    expect(ref.current?.classList.contains("p-xl")).toBe(true)
    expect(ref.current?.classList.contains("p-2xl")).toBe(false)
    act(() => ref.current?.click())
    expect(clicks).toEqual(["section"])
    act(() => root.unmount())
  })
})

describe("EmptyState spec", () => {
  test("every bound token appears on its part", () => {
    const section = sectionFor(<EmptyState title="No projects" description="Create one." icon={<TrayIcon size={20} weight="regular" />} action={<Button>Create project</Button>} />)
    for (const binding of bindingsFor(emptyStateSpec, {})) {
      const part = binding.part === "root" ? section : section.querySelector(`[data-slot="empty-state-${binding.part}"]`)
      expect(part?.classList.contains(binding.className), `${binding.part}.${binding.property}`).toBe(true)
    }
  })

  test("every token class has a binding", () => {
    const section = sectionFor(<EmptyState title="No projects" description="Create one." icon={<TrayIcon size={20} weight="regular" />} action={<span>Create project</span>} />)
    const bound = new Set(bindingsFor(emptyStateSpec, {}).map((binding) => binding.className))
    const elements = [section, ...section.querySelectorAll('[data-slot^="empty-state-"]')]
    // text-center positions text without selecting a token color or type scale.
    const unbound = elements.flatMap((element) => [...element.classList]).filter((className) => TOKEN_UTILITY.test(className) && !bound.has(className) && className !== "text-center")
    expect(unbound).toEqual([])
  })

  test("first-use and filtered-results examples render in the JSX subset", () => {
    for (const example of emptyStateSpec.examples) {
      const out = html(<>{renderJsx(parseJsx(example.code), { components: { EmptyState, Link, Button, TrayIcon, MagnifyingGlassIcon } })}</>)
      expect(out).toContain('data-slot="empty-state"')
    }
  })
})

export function EmptyStateTitleTypeCoverage() {
  // @ts-expect-error an empty successful result requires a title
  return <EmptyState description="Create a project." />
}
