// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/link.spec.json"
import { parseJsx, printJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Link } from "@/registry/werewolf/ui/link"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
// JSON imports widen literals; the shared schema tests validate this local spec.
const linkSpec = spec as ComponentSpec
const variants = ["default", "subtle"] as const
const TOKEN_UTILITY = /^(?:[^\s:]+:)*(?:bg|text|border|rounded|h|p|px|py|pb|gap|font|duration|ease|shadow|backdrop-blur|scale|overlay)-|^(?:[^\s:]+:)*min-[hw]-\(--|^(?:[^\s:]+:)*(?:border|focus-ring)$/
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
function anchorFor(node: React.ReactElement): HTMLAnchorElement {
  const wrapper = document.createElement("div")
  wrapper.innerHTML = html(node)
  const anchor = wrapper.querySelector("a")
  if (!anchor) throw new Error("Expected a link anchor")
  return anchor
}

describe("Link markup", () => {
  test("both variants are always underlined and keep visible keyboard focus", () => {
    for (const variant of variants) {
      const anchor = anchorFor(<Link href="#guide" variant={variant}>Guide</Link>)
      expect(anchor.getAttribute("href")).toBe("#guide")
      expect(anchor.classList.contains("underline")).toBe(true)
      expect(anchor.classList.contains("focus-visible:focus-ring")).toBe(true)
      expect(anchor.classList.contains("transition-colors")).toBe(false)
      expect(anchor.getAttribute("data-variant")).toBe(variant)
    }
  })

  test("external adds only a decorative icon and keeps its target optional", () => {
    const anchor = anchorFor(<Link href="https://example.com" external>Guide</Link>)
    expect(anchor.hasAttribute("target")).toBe(false)
    expect(anchor.hasAttribute("rel")).toBe(false)
    expect(anchor.textContent).toBe("Guide")
    const icon = anchor.querySelector("svg")
    expect(icon?.getAttribute("aria-hidden")).toBe("true")
    expect(icon?.getAttribute("width")).toBe("16")
    expect(anchor.classList.contains("[&_svg]:text-icon-accent")).toBe(true)
    expect(anchorFor(<Link href="#guide" variant="subtle" external>Guide</Link>).classList.contains("[&_svg]:text-icon-secondary")).toBe(true)
  })

  test("new-tab links retain caller rel values and deduplicate safe values", () => {
    const anchor = anchorFor(<Link href="#guide" target="_blank" rel="help noopener help">Guide</Link>)
    expect(anchor.getAttribute("rel")?.split(/\s+/)).toEqual(["help", "noopener", "noreferrer"])
    expect(anchorFor(<Link href="#guide" target="_self" rel="help">Guide</Link>).getAttribute("rel")).toBe("help")
    expect(anchorFor(<Link href="#guide" target="_blank">Guide</Link>).getAttribute("rel")).toBe("noopener noreferrer")
    expect(anchorFor(<Link href="#guide" target="_BLANK">Guide</Link>).getAttribute("rel")).toBe("noopener noreferrer")
  })

  test("asChild keeps the child destination, target, name and rel values without a nested anchor", () => {
    const anchor = anchorFor(<Link asChild external target="_self" rel="help"><a href="#child" target="_blank" rel="author" aria-label="Read guide">Guide</a></Link>)
    expect(anchor.querySelector("a")).toBeNull()
    expect(anchor.getAttribute("href")).toBe("#child")
    expect(anchor.getAttribute("target")).toBe("_blank")
    expect(anchor.getAttribute("aria-label")).toBe("Read guide")
    expect(anchor.getAttribute("rel")?.split(/\s+/)).toEqual(["help", "author", "noopener", "noreferrer"])
    expect(anchor.textContent).toBe("Guide")
    expect(anchor.querySelector("svg")).not.toBeNull()
  })

  test("child target takes precedence when determining the safe rel", () => {
    const anchor = anchorFor(<Link asChild target="_blank"><a href="#child" target="_self" rel="author">Guide</a></Link>)
    expect(anchor.getAttribute("target")).toBe("_self")
    expect(anchor.getAttribute("rel")).toBe("author")
  })

  test("native attrs and class overrides pass through", () => {
    const anchor = anchorFor(<Link href="#guide" download="guide.txt" className="text-text-primary" title="Read the guide">Guide</Link>)
    expect(anchor.getAttribute("download")).toBe("guide.txt")
    expect(anchor.getAttribute("title")).toBe("Read the guide")
    expect(anchor.classList.contains("text-text-primary")).toBe(true)
    expect(anchor.classList.contains("text-text-accent")).toBe(false)
  })
})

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

describe("Link composition", () => {
  test("native ref and click handler reach the anchor", () => {
    const ref = React.createRef<HTMLAnchorElement>()
    const events: string[] = []
    act(() => root.render(<Link ref={ref} href="#guide" onClick={(event) => { event.preventDefault(); events.push("native") }}>Guide</Link>))
    expect(ref.current).toBe(container.querySelector("a"))
    act(() => ref.current?.click())
    expect(events).toEqual(["native"])
  })

  test("a router adapter keeps its destination, both refs and both event handlers", () => {
    function RouterLink({ to, ...props }: React.ComponentProps<"a"> & { to: string }) {
      return <a href={to} {...props} />
    }
    const parentRef = React.createRef<HTMLAnchorElement>()
    const childRef = React.createRef<HTMLAnchorElement>()
    const events: string[] = []
    act(() => root.render(<Link asChild ref={parentRef} external onClick={(event) => { expect(event.defaultPrevented).toBe(true); events.push("parent") }}>
      <RouterLink ref={childRef} to="#router" target="_blank" rel="author" onClick={(event) => { event.preventDefault(); events.push("child") }}>Router guide</RouterLink>
    </Link>))
    const anchor = container.querySelector("a")
    expect(parentRef.current).toBe(anchor)
    expect(childRef.current).toBe(anchor)
    expect(anchor?.getAttribute("href")).toBe("#router")
    expect(anchor?.getAttribute("rel")).toBe("author noopener noreferrer")
    act(() => anchor?.click())
    expect(events).toEqual(["child", "parent"])
    act(() => root.render(null))
    expect(parentRef.current).toBeNull()
    expect(childRef.current).toBeNull()
  })
})

describe("Link spec", () => {
  test("examples survive printing without losing text spacing", () => {
    for (const example of linkSpec.examples) {
      const parsed = parseJsx(example.code)
      expect(parseJsx(printJsx(parsed))).toEqual(parsed)
    }
  })

  test.each(variants)("variant=%s applies every token to its part", (variant) => {
    const anchor = anchorFor(<Link variant={variant} external href="#guide">Guide</Link>)
    for (const binding of bindingsFor(linkSpec, { variant })) expect(anchor.classList.contains(binding.className), `${binding.part}.${binding.property}`).toBe(true)
  })

  test.each(variants)("variant=%s has no unbound token class", (variant) => {
    const anchor = anchorFor(<Link variant={variant} external href="#guide">Guide</Link>)
    const bound = new Set(bindingsFor(linkSpec, { variant }).map((binding) => binding.className))
    expect([...anchor.classList].filter((className) => TOKEN_UTILITY.test(className) && !bound.has(className))).toEqual([])
  })

  test("examples render in the supported JSX subset", () => {
    for (const example of linkSpec.examples) expect(html(<>{renderJsx(parseJsx(example.code), { components: { Link } })}</>)).toContain('data-slot="link"')
  })
})
