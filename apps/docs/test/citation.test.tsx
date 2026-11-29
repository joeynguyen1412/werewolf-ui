// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest"

import { expectEscapeRestoresFocus } from "./helpers/keyboard"
import spec from "../../../components/citation.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import {
  Citation,
  citationContentClassName,
  citationDomainClassName,
  citationLinkClassName,
  citationSnippetClassName,
  citationTriggerClassName,
} from "@/registry/werewolf/ui/citation"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const citationSpec = spec as ComponentSpec
const tick = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)))

const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

describe("Citation markup", () => {
  test("renders compact numbered pill with derived domain in aria-label and 44px touch hit area", () => {
    const out = dom(
      <Citation index={1} title="Design tokens reference" href="https://www.werewolf-ui.dev/docs/tokens" />
    )
    const trigger = slot(out, "citation")!
    expect(trigger.tagName).toBe("BUTTON")
    expect(trigger.getAttribute("type")).toBe("button")
    expect(trigger.textContent).toBe("[1]")
    expect(trigger.getAttribute("aria-label")).toBe("Design tokens reference (werewolf-ui.dev)")
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog")
    expect(trigger.getAttribute("aria-expanded")).toBe("false")
    expect(trigger.className).toContain("before:min-h-(--size-target-min)")
    expect(trigger.className).toContain("before:min-w-(--size-target-min)")
  })

  test("showDomain displays domain beside index and omitted index falls back to domain", () => {
    const withDomain = dom(
      <Citation index={2} showDomain title="Color system" href="https://docs.werewolf-ui.dev/colors" />
    )
    const trigger = slot(withDomain, "citation")!
    expect(slot(trigger, "citation-index")!.textContent).toBe("[2]")
    expect(slot(trigger, "citation-pill-domain")!.textContent).toBe("docs.werewolf-ui.dev")

    const noIndex = dom(
      <Citation title="CLI guide" href="https://werewolf-ui.dev/docs/cli" domain="werewolf-ui.dev" />
    )
    expect(slot(noIndex, "citation")!.textContent).toBe("werewolf-ui.dev")
  })

  test("handles relative or invalid href safely without crashing", () => {
    const rel = dom(<Citation index={1} title="Local doc" href="/docs/tokens" />)
    expect(slot(rel, "citation")!.getAttribute("aria-label")).toBe("Local doc (/docs/tokens)")

    const bad = dom(<Citation index={1} title="Unsafe" href="javascript:alert(1)" defaultOpen />)
    expect(slot(bad, "citation")!.getAttribute("aria-label")).toContain("Unsafe")
  })
})

describe("Citation popover interactions", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  const trigger = () => container.querySelector('[data-slot="citation"]') as HTMLButtonElement
  const panel = () => document.querySelector<HTMLElement>('[data-slot="popover-content"]')

  test("opens source preview card with domain, external link, and optional snippet", async () => {
    await act(async () =>
      root.render(
        <Citation
          index={1}
          title="Design tokens reference"
          href="https://www.werewolf-ui.dev/docs/tokens"
          snippet="Two DTCG layers hold user choices and public role tokens."
        />
      )
    )
    expect(panel()).toBeNull()

    await act(async () => trigger().click())
    const popover = panel()!
    expect(popover).not.toBeNull()
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    expect(popover.getAttribute("role")).toBe("dialog")

    const domain = slot(popover, "citation-domain")!
    expect(domain.textContent).toBe("werewolf-ui.dev")
    expect(domain.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")

    const link = slot(popover, "citation-title") as HTMLAnchorElement
    expect(link.tagName).toBe("A")
    expect(link.textContent).toBe("Design tokens reference")
    expect(link.getAttribute("href")).toBe("https://www.werewolf-ui.dev/docs/tokens")
    expect(link.getAttribute("target")).toBe("_blank")
    expect(link.getAttribute("rel")).toBe("noopener noreferrer")
    expect(popover.getAttribute("aria-labelledby")).toBe(link.id)

    expect(slot(popover, "citation-snippet")!.textContent).toBe(
      "Two DTCG layers hold user choices and public role tokens."
    )
  })

  test("Escape closes popover and restores focus to the citation pill", async () => {
    await act(async () =>
      root.render(
        <Citation index={1} title="Design tokens" href="https://werewolf-ui.dev/docs/tokens" />
      )
    )
    await expectEscapeRestoresFocus(trigger(), () => trigger().click(), () => panel())
    await tick()
    expect(document.activeElement).toBe(trigger())
  })

  test("supports controlled open and onOpenChange", async () => {
    const changes: boolean[] = []
    await act(async () =>
      root.render(
        <Citation
          index={1}
          title="Tokens"
          href="https://werewolf-ui.dev/docs/tokens"
          open={false}
          onOpenChange={(next) => changes.push(next)}
        />
      )
    )
    await act(async () => trigger().click())
    expect(changes).toEqual([true])
    expect(panel()).toBeNull()

    await act(async () =>
      root.render(
        <Citation
          index={1}
          title="Tokens"
          href="https://werewolf-ui.dev/docs/tokens"
          open={true}
          onOpenChange={(next) => changes.push(next)}
        />
      )
    )
    expect(panel()).not.toBeNull()
  })

  test("neutralizes javascript: URLs in the rendered preview link", async () => {
    await act(async () =>
      root.render(<Citation index={1} title="Bad link" href="javascript:alert(1)" defaultOpen />)
    )
    const link = slot(panel()!, "citation-title") as HTMLAnchorElement
    expect(link.getAttribute("href")).toBe("#")
  })
})

describe("Citation matches components/citation.spec.json", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver
  })

  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
  })

  test("every bound token appears as a class on its part", async () => {
    await act(async () =>
      root.render(
        <Citation
          index={1}
          title="Tokens"
          href="https://werewolf-ui.dev/docs/tokens"
          snippet="Short excerpt."
          defaultOpen
        />
      )
    )
    const triggerEl = container.querySelector('[data-slot="citation"]')!
    const contentEl = document.querySelector('[data-slot="popover-content"]')!
    const partClasses: Record<string, Set<string>> = {
      root: new Set(triggerEl.className.split(/\s+/)),
      hitArea: new Set(triggerEl.className.split(/\s+/)),
      content: new Set(contentEl.className.split(/\s+/)),
      domain: new Set(slot(contentEl, "citation-domain")!.className.split(/\s+/)),
      link: new Set(slot(contentEl, "citation-title")!.className.split(/\s+/)),
      snippet: new Set(slot(contentEl, "citation-snippet")!.className.split(/\s+/)),
    }

    const missing = bindingsFor(citationSpec, {})
      .filter((b) => !partClasses[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected ${b.className})`)
    expect(missing).toEqual([])
  })

  test("exported class strings hold required styling and target tokens", () => {
    expect(citationTriggerClassName).toContain("h-inline-sm")
    expect(citationTriggerClassName).toContain("rounded-full")
    expect(citationTriggerClassName).toContain("bg-background-gray")
    expect(citationTriggerClassName).toContain("text-text-secondary")
    expect(citationTriggerClassName).toContain("font-mono")
    expect(citationTriggerClassName).toContain("text-xs")
    expect(citationTriggerClassName).toContain("px-xs")
    expect(citationTriggerClassName).toContain("gap-2xs")
    expect(citationTriggerClassName).toContain("focus-visible:focus-ring")
    expect(citationTriggerClassName).toContain("before:min-h-(--size-target-min)")
    expect(citationContentClassName).toContain("gap-xs")
    expect(citationDomainClassName).toContain("text-text-tertiary")
    expect(citationLinkClassName).toContain("underline")
    expect(citationSnippetClassName).toContain("text-text-secondary")
  })

  test("every spec example renders", () => {
    for (const example of citationSpec.examples) {
      const html = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(html, example.title).toContain('data-slot="citation"')
    }
  })
})
