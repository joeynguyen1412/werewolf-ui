// @vitest-environment jsdom
// Markup and token bindings, then the photo and fallback swap in jsdom with a stand-in for window.Image.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import { IconUser } from "@tabler/icons-react"

import spec from "../../../components/avatar.spec.json"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar, avatarImageClassName, avatarVariants } from "@/registry/werewolf/ui/avatar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const avatarSpec = spec as ComponentSpec
type Args = NonNullable<Parameters<typeof avatarVariants>[0]>
type Variant = NonNullable<Args["variant"]>
type Color = NonNullable<Args["color"]>
type Size = NonNullable<Args["size"]>
const variants = avatarSpec.props.variant.values as Variant[]
const colors = avatarSpec.props.color.values as Color[]
const sizes = avatarSpec.props.size.values as Size[]
const html = (node: React.ReactElement) => renderToStaticMarkup(node)
const rootClasses = (markup: string) => new Set(markup.match(/class="([^"]*)"/)?.[1].split(" "))
const combos = variants.flatMap((variant) => colors.flatMap((color) => sizes.map((size) => ({ variant, color, size }))))

describe("Avatar", () => {
  test("renders a span with the spec defaults: soft, gray, md", () => {
    const markup = html(<Avatar alt="Ada Lovelace">AL</Avatar>)
    expect(markup).toMatch(/^<span /)
    for (const [prop, value] of [["variant", "soft"], ["color", "gray"], ["size", "md"]]) {
      expect(avatarSpec.props[prop].default).toBe(value)
      expect(markup).toContain(`data-${prop}="${value}"`)
    }
    expect(rootClasses(markup)).toContain("bg-background-gray")
    expect(rootClasses(markup)).toContain("size-8")
  })

  test("alt names the root as an image, so the photo and the initials share one name", () => {
    const markup = html(<Avatar alt="Ada Lovelace">AL</Avatar>)
    expect(avatarSpec.a11y.role).toBe("img")
    expect(markup).toMatch(/^<span[^>]* role="img" aria-label="Ada Lovelace"/)
    expect(markup).not.toContain("aria-hidden")
  })

  test('alt="" hides the avatar from screen readers and gives it no role', () => {
    const markup = html(<Avatar alt="">AL</Avatar>)
    expect(markup).toMatch(/^<span[^>]* aria-hidden="true"/)
    expect(markup).not.toContain("role=")
    expect(markup).not.toContain("aria-label")
  })

  test("on the server, the initials render and the photo waits for the client", () => {
    const markup = html(<Avatar src="/ada.jpg" alt="Ada Lovelace">AL</Avatar>)
    expect(markup).toContain('data-slot="avatar-fallback"')
    expect(markup).toContain(">AL</span>")
    expect(markup).not.toContain("<img")
  })

  test("sizes are 20, 24, 32, 40 and 48px from the numeric size scale", () => {
    const px = { xs: "size-5", sm: "size-6", md: "size-8", lg: "size-10", xl: "size-12" }
    for (const size of sizes) expect(avatarVariants({ size }).split(/\s+/)).toContain(px[size])
  })

  test("an icon fallback is 12, 16 or 20px by size, unless it sets its own size", () => {
    const px = { xs: "size-icon-sm", sm: "size-icon-sm", md: "size-icon-md", lg: "size-icon-lg", xl: "size-6" }
    for (const size of sizes) expect(avatarVariants({ size }).split(/\s+/)).toContain(`[&_svg:not([class*='size-'])]:${px[size]}`)
    expect(html(<Avatar alt="Guest"><IconUser size={16} /></Avatar>)).toContain("<svg")
  })

  test("className overrides the conflicting class instead of stacking", () => {
    const classes = rootClasses(html(<Avatar alt="" className="size-12">AL</Avatar>))
    expect(classes).toContain("size-12")
    expect(classes).not.toContain("size-8")
  })
})

describe("Avatar matches components/avatar.spec.json", () => {
  test.each(combos)("variant=$variant color=$color size=$size applies every bound token", (selection) => {
    const classes = new Set(avatarVariants(selection).split(/\s+/))
    const image = new Set(avatarImageClassName.split(/\s+/))
    const missing = bindingsFor(avatarSpec, selection)
      .filter((b) => !(b.part === "image" ? image : classes).has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test.each(combos)("variant=$variant color=$color size=$size has one fill and one text color", (selection) => {
    const classes = avatarVariants(selection).split(/\s+/)
    expect(classes.filter((c) => /^bg-/.test(c))).toHaveLength(1)
    expect(classes.filter((c) => /^text-text-/.test(c))).toHaveLength(1)
  })

  test("soft is background-<hue> with text-<hue>; solid is <hue> with text-on-<hue> and no icon color", () => {
    for (const color of colors) {
      const soft = new Set(avatarVariants({ variant: "soft", color }).split(/\s+/))
      expect(soft).toContain(`bg-background-${color}`)
      expect(soft).toContain(`text-text-${color}`)
      expect(soft).toContain(`[&_svg]:text-text-${color}`)
      const solid = avatarVariants({ variant: "solid", color }).split(/\s+/)
      expect(solid).toContain(`bg-${color}`)
      expect(solid).toContain(`text-text-on-${color}`)
      expect(solid.filter((c) => c.startsWith("[&_svg]:text-")), color).toEqual([])
    }
  })

  test("never the accent or a status color as the fill", () => {
    expect(avatarSpec.props.color.values).not.toContain("accent")
    for (const selection of combos) {
      expect(avatarVariants(selection)).not.toMatch(/\bbg-(accent|danger|success|warning|info|background-(danger|success|warning|info))\b/)
    }
  })

  test("every spec example names the avatar with alt and puts no icon on a solid", () => {
    for (const ex of avatarSpec.examples) {
      for (const tag of ex.code.match(/<Avatar\b[^>]*>/g) ?? []) expect(tag, ex.title).toMatch(/ alt="[^"]*"/)
      for (const m of ex.code.matchAll(/<Avatar\b[^>]*variant="solid"[^>]*>([\s\S]*?)<\/Avatar>/g)) expect(m[1], ex.title).not.toMatch(/Icon\b/)
    }
  })
})

describe("Avatar photo in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  // Stands in for window.Image: "loads" any URL after a tick, except one with "broken" in it.
  class FakeImage extends EventTarget {
    complete = false
    naturalWidth = 0
    referrerPolicy = ""
    crossOrigin: string | null = null
    set src(url: string) {
      setTimeout(() => {
        this.complete = true
        if (url.includes("broken")) this.dispatchEvent(new Event("error"))
        else {
          this.naturalWidth = 64
          this.dispatchEvent(new Event("load"))
        }
      })
    }
  }

  beforeEach(() => {
    vi.stubGlobal("Image", FakeImage)
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  const render = async (node: React.ReactElement) => {
    await act(async () => root.render(node))
    await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
  }

  test("a photo that loads replaces the initials and is decorative inside the named root", async () => {
    await render(<Avatar src="/ada.jpg" alt="Ada Lovelace">AL</Avatar>)
    const img = container.querySelector("img")!
    expect(img.getAttribute("src")).toBe("/ada.jpg")
    expect(img.getAttribute("alt")).toBe("")
    expect(img.className).toContain("object-cover")
    expect(container.querySelector('[data-slot="avatar-fallback"]')).toBeNull()
    expect(container.querySelector('[data-slot="avatar"]')!.getAttribute("aria-label")).toBe("Ada Lovelace")
  })

  test("a photo that fails keeps the initials and the name", async () => {
    await render(<Avatar src="/broken.jpg" alt="Ada Lovelace">AL</Avatar>)
    expect(container.querySelector("img")).toBeNull()
    expect(container.querySelector('[data-slot="avatar-fallback"]')!.textContent).toBe("AL")
    expect(container.querySelector('[data-slot="avatar"]')!.getAttribute("aria-label")).toBe("Ada Lovelace")
  })

  test("without src, the initials show", async () => {
    await render(<Avatar alt="Ada Lovelace">AL</Avatar>)
    expect(container.querySelector("img")).toBeNull()
    expect(container.textContent).toBe("AL")
  })
})

// Type check only (tsc): an avatar must be named, or marked decorative with alt="".
export function AvatarNeedsAlt() {
  return (
    <>
      {/* @ts-expect-error alt is required */}
      <Avatar>AL</Avatar>
      <Avatar alt="Ada Lovelace">AL</Avatar>
      <Avatar alt="">AL</Avatar>
    </>
  )
}

describe("Avatar photo", () => {
  test("fades in once loaded with an existing duration token, and not under reduced motion", () => {
    const classes = avatarImageClassName.split(" ")
    expect(classes).toEqual(expect.arrayContaining(["starting:opacity-0", "transition-opacity", "duration-medium", "motion-reduce:transition-none"]))
  })
})
