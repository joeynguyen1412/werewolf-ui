// @vitest-environment jsdom
// Markup, token bindings, and the load, error and src-change states in jsdom (load events fired by hand).
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/image.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { exampleHandlers, samplePhoto, scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Image, imageBlurredClassName, imageClassName, imageRadiusVariants, imageRootClassName } from "@/registry/werewolf/ui/image"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const imageSpec = spec as ComponentSpec
// React may put a preload link for the full image before the markup; it is not part of the component.
const html = (node: React.ReactElement) => renderToStaticMarkup(node).replace(/^<link rel="preload"[^>]*\/>/, "")
const classesOf = (s: string) => new Set(s.split(/\s+/))

describe("Image markup", () => {
  test("the frame reserves its space from ratio before anything loads", () => {
    const out = html(<Image src="/a.webp" alt="A hill" ratio="16:9" />)
    expect(out).toMatch(/^<span data-slot="image" data-status="loading" class="[^"]+" style="aspect-ratio:16 \/ 9">/)
    expect(html(<Image src="/a.webp" alt="A hill" ratio="21:9" />)).toContain("style=\"aspect-ratio:21 / 9\"")
    expect(html(<Image src="/a.webp" alt="A hill" ratio="3:2" />)).toContain("style=\"aspect-ratio:3 / 2\"")
    expect(html(<Image src="/a.webp" alt="A hill" ratio="4:3" />)).toContain("style=\"aspect-ratio:4 / 3\"")
    expect(html(<Image src="/a.webp" alt="A hill" ratio="1:1" />)).toContain("style=\"aspect-ratio:1 / 1\"")
  })

  test("radius switches between theme container radius and full rounding", () => {
    expect(html(<Image src="/a.webp" alt="A hill" />)).toContain("rounded-container")
    expect(html(<Image src="/a.webp" alt="A hill" radius="full" />)).toContain("rounded-full")
  })

  test("the blurred copy shows first and is hidden from screen readers; the full image starts transparent", () => {
    const out = html(<Image src="/a.webp" placeholderSrc="data:image/webp;base64,AAAA" alt="A hill" />)
    expect(out).toContain('<img data-slot="image-blurred" src="data:image/webp;base64,AAAA" alt="" aria-hidden="true"')
    expect(out).toMatch(/<img data-slot="image-full" src="\/a.webp" alt="A hill" class="[^"]*\bopacity-0\b/)
    expect(out).not.toContain('data-loaded=""')
  })

  test("without src only the blurred copy (or the gray frame) is drawn", () => {
    expect(html(<Image placeholderSrc="data:x" alt="A hill" />)).not.toContain("image-full")
    // Until there is a src, the frame carries the name.
    expect(html(<Image alt="A hill" />)).toBe(`<span data-slot="image" data-status="loading" role="img" aria-label="A hill" class="${imageRootClassName} ${imageRadiusVariants.auto}"></span>`)
    expect(html(<Image alt="" />)).not.toContain("role=")
  })

  test("the fade uses an existing duration token and stops under reduced motion; no raw durations", () => {
    const classes = classesOf(imageClassName)
    for (const c of ["transition-opacity", "duration-medium", "ease-standard", "motion-reduce:transition-none", "data-loaded:opacity-100"]) expect(classes).toContain(c)
    expect([...classes].filter((c) => /^duration-\d|\[\d+m?s\]/.test(c))).toEqual([])
  })

  test("without JavaScript the full image is drawn plainly in noscript", () => {
    expect(html(<Image src="/a.webp" alt="A hill" />)).toContain("<noscript>")
  })
})

describe("Image loading in the browser", () => {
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
  const full = () => container.querySelector<HTMLImageElement>('[data-slot="image-full"]')!
  const frame = () => container.querySelector<HTMLElement>('[data-slot="image"]')!

  test("fades the full image in once it has loaded", () => {
    let loaded = 0
    act(() => root.render(<Image src="/a.webp" placeholderSrc="data:x" alt="A hill" onLoad={() => loaded++} />))
    expect(frame().dataset.status).toBe("loading")
    expect(full().hasAttribute("data-loaded")).toBe(false)
    act(() => full().dispatchEvent(new Event("load")))
    expect(frame().dataset.status).toBe("loaded")
    expect(full().hasAttribute("data-loaded")).toBe(true)
    expect(loaded).toBe(1)
  })

  test("a failed image shows, so the broken-image box and alt text replace the placeholder", () => {
    act(() => root.render(<Image src="/missing.webp" alt="A hill" />))
    act(() => full().dispatchEvent(new Event("error")))
    expect(frame().dataset.status).toBe("error")
    expect(full().hasAttribute("data-loaded")).toBe(true)
  })

  test("a new src shows the blurred copy again until the new image loads", () => {
    act(() => root.render(<Image src="/a.webp" placeholderSrc="data:x" alt="A hill" />))
    act(() => full().dispatchEvent(new Event("load")))
    act(() => root.render(<Image src="/b.webp" placeholderSrc="data:x" alt="A hill" />))
    expect(frame().dataset.status).toBe("loading")
    expect(full().hasAttribute("data-loaded")).toBe(false)
  })
})

describe("Image matches components/image.spec.json", () => {
  test("applies every bound token", () => {
    for (const radius of ["auto", "full"] as const) {
      const byPart: Record<string, Set<string>> = {
        root: new Set([...classesOf(imageRootClassName), ...classesOf(imageRadiusVariants[radius])]),
        blurred: classesOf(imageBlurredClassName),
        image: classesOf(imageClassName),
      }
      const missing = bindingsFor(imageSpec, { radius })
        .filter((b) => !byPart[b.part]?.has(b.className))
        .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
      expect(missing, radius).toEqual([])
    }
  })

  test("every example renders with an alt and a reserved ratio", () => {
    for (const example of imageSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out, example.title).toMatch(new RegExp(`(alt|aria-label)="${samplePhoto.alt}"`))
      expect(out, example.title).toMatch(/aspect-ratio:\d+ \/ \d+/)
    }
  })

  test("the sample placeholder is an inline data URL, small enough to ship with the page", () => {
    expect(samplePhoto.placeholder).toMatch(/^data:image\/webp;base64,/)
    expect(samplePhoto.placeholder.length).toBeLessThan(400)
  })
})
