// @vitest-environment jsdom
// The component pages bring the demo of every component. Links to them on the home page and in its header and footer
// wait for the reader to reach for them, so a visitor who never opens Components does not download the demos.
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push() {}, refresh() {} }) }))
vi.mock("next/link", () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ href, prefetch, ...props }: React.ComponentProps<"a"> & { prefetch?: boolean | null }) => (
    <a href={href} data-prefetch={prefetch === false ? "off" : "on"} {...props} />
  ),
}))
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
)
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
)
vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }))
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const { ComponentWall } = await import("@/components/home/component-wall")
const { Hero } = await import("@/components/home/hero")
const { SiteFooter } = await import("@/components/site-footer")
const { SiteHeader } = await import("@/components/site-header")
const { homeCopy } = await import("@/lib/docs/home")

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

const links = (selector: string) => [...container.querySelectorAll<HTMLAnchorElement>(selector)]
const TO_COMPONENTS = 'a[href^="/components"]'

test.each([
  ["hero", () => <Hero lang="en" copy={homeCopy("en")} />, 1],
  ["component wall", () => <ComponentWall lang="en" copy={homeCopy("en").wall} count={85} nativeCount={69} browse="Browse components" command="npx werewolf-ui add button" />, 1],
  ["header", () => <SiteHeader lang="en" searchGroups={[]} />, 90],
  ["footer", () => <SiteFooter lang="en" />, 1],
] as const)("the %s does not load the component pages until a reader reaches for the link", (_, render, least) => {
  act(() => root.render(render()))
  const found = links(TO_COMPONENTS)
  expect(found.length).toBeGreaterThanOrEqual(least)
  expect(found.filter((link) => link.dataset.prefetch !== "off").map((link) => link.href)).toEqual([])
  // The other pages are light, so they still load ahead.
  expect(links('a[href^="/docs"]').every((link) => link.dataset.prefetch === "on")).toBe(true)
})

test.each([
  ["a mouse", (link: HTMLElement) => link.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))],
  ["a touch", (link: HTMLElement) => link.dispatchEvent(new Event("touchstart", { bubbles: true }))],
  ["keyboard focus", (link: HTMLElement) => link.focus()],
])("%s on the link loads the page", (_, reach) => {
  act(() => root.render(<SiteFooter lang="en" />))
  const [link] = links(TO_COMPONENTS)
  act(() => void reach(link))
  expect(link.dataset.prefetch).toBe("on")
})
