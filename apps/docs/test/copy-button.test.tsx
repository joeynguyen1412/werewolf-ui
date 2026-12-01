// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/copy-button.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { CopyButton, copyButtonVariants } from "@/registry/werewolf/ui/copy-button"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const copyButtonSpec = spec as ComponentSpec
const variants = copyButtonSpec.props.variant.values as ("ghost" | "secondary" | "soft")[]
const sizes = copyButtonSpec.props.size.values as ("sm" | "md" | "lg" | "xl")[]
const CHECK_PATH = "M5 12l5 5l10 -10"

const icon = (button: HTMLElement, slot: "copy-button-copy" | "copy-button-check") =>
  button.querySelector<SVGElement>(`[data-slot="${slot}"]`)!

const classNameOf = (el: Element) => el.getAttribute("class") ?? ""

const labelParts = (button: HTMLElement) =>
  [...button.querySelectorAll("[data-slot='copy-button-label'] span")].map((el) => ({
    text: el.textContent,
    hidden: el.classList.contains("opacity-0"),
  }))

const dom = (node: React.ReactElement) => {
  const host = document.createElement("div")
  host.innerHTML = renderToStaticMarkup(node)
  return host.firstElementChild as HTMLElement
}

describe("CopyButton markup", () => {
  test("renders a type=button icon-only control with spec defaults and polite status region", () => {
    const button = dom(<CopyButton value="npm i werewolf-ui" />)
    expect(button.tagName).toBe("BUTTON")
    expect(button.getAttribute("type")).toBe("button")
    expect(button.getAttribute("data-slot")).toBe("copy-button")
    expect(button.getAttribute("data-variant")).toBe("ghost")
    expect(button.getAttribute("data-size")).toBe("md")
    expect(button.getAttribute("data-icon-only")).toBe("true")
    expect(button.getAttribute("aria-label")).toBe("Copy")
    expect(button.querySelector('[data-slot="copy-button-label"]')).toBeNull()

    const status = button.querySelector('[data-slot="copy-button-status"]')!
    expect(status.getAttribute("role")).toBe("status")
    expect(status.classList.contains("sr-only")).toBe(true)
    expect(status.textContent).toBe("")

    const copy = icon(button, "copy-button-copy")
    const check = icon(button, "copy-button-check")
    expect(copy.classList.contains("opacity-0")).toBe(false)
    expect(check.classList.contains("opacity-0")).toBe(true)
    expect(classNameOf(check)).toContain("icon-check-draw")
    expect(check.hasAttribute("data-copied")).toBe(false)
    expect(classNameOf(copy)).toContain("motion-safe:transition-[opacity,scale]")
    expect(classNameOf(copy)).toContain("transition-opacity")
    expect(classNameOf(copy)).not.toContain("icon-leave-scale")
  })

  test("IconCheck last path is the Tabler check stroke that icon-check-draw targets", () => {
    const check = icon(dom(<CopyButton value="npm i werewolf-ui" />), "copy-button-check")
    const paths = [...check.querySelectorAll("path")]
    expect(paths.length).toBeGreaterThanOrEqual(1)
    expect(paths.at(-1)?.getAttribute("d")).toBe(CHECK_PATH)
    const box = paths[0]
    if (paths.length > 1) expect(box.getAttribute("stroke")).toBe("none")
    // 5√2 + 10√2 ≈ 21.21; the utility uses 22 so the tip finishes inside the stroke.
    expect(5 * Math.SQRT2 + 10 * Math.SQRT2).toBeGreaterThan(21)
    expect(5 * Math.SQRT2 + 10 * Math.SQRT2).toBeLessThan(22)
  })

  test("iconOnly={false} shows the text label beside the icon", () => {
    const button = dom(<CopyButton value="npm i werewolf-ui" iconOnly={false} label="Copy command" />)
    expect(button.hasAttribute("data-icon-only")).toBe(false)
    expect(button.getAttribute("aria-label")).toBe("Copy command")
    expect(labelParts(button)).toEqual([
      { text: "Copy command", hidden: false },
      { text: "Copied", hidden: true },
    ])
    const label = button.querySelector('[data-slot="copy-button-label"]')!
    expect(label.className).toContain("grid")
    expect(label.className).toContain("*:col-start-1")
    expect(label.className).toContain("*:transition-opacity")
  })

  test("icon size is 16 in sm, md, lg and 20 in xl", () => {
    for (const size of sizes) {
      const button = dom(<CopyButton value="x" size={size} />)
      const expected = size === "xl" ? "20" : "16"
      for (const svg of button.querySelectorAll("svg")) {
        expect(svg.getAttribute("width"), size).toBe(expected)
        expect(svg.getAttribute("height"), size).toBe(expected)
      }
    }
  })
})

describe("CopyButton clipboard and ARIA behavior", () => {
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
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  const buttonEl = () => container.querySelector<HTMLButtonElement>('[data-slot="copy-button"]')!
  const statusEl = () => container.querySelector<HTMLElement>('[data-slot="copy-button-status"]')!

  test("writes to clipboard, draws the check, announces copiedLabel, calls onCopy, and resets after timeout", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const onCopy = vi.fn()

    await act(async () =>
      root.render(<CopyButton value="secret-key" label="Copy key" copiedLabel="Key copied" timeout={1500} onCopy={onCopy} />)
    )
    expect(buttonEl().getAttribute("aria-label")).toBe("Copy key")

    await act(async () => {
      buttonEl().click()
    })

    expect(writeText).toHaveBeenCalledWith("secret-key")
    expect(onCopy).toHaveBeenCalledWith("secret-key")
    expect(buttonEl().getAttribute("data-copied")).toBe("true")
    expect(buttonEl().getAttribute("aria-label")).toBe("Key copied")
    expect(statusEl().textContent).toBe("Key copied")

    const copyMark = icon(buttonEl(), "copy-button-copy")
    const checkMark = icon(buttonEl(), "copy-button-check")
    expect(copyMark.classList.contains("opacity-0")).toBe(true)
    expect(classNameOf(copyMark)).toContain("motion-safe:icon-leave-scale")
    expect(checkMark.classList.contains("opacity-0")).toBe(false)
    expect(checkMark.getAttribute("data-copied")).toBe("true")
    expect(classNameOf(checkMark)).toContain("icon-check-draw")
    expect(buttonEl().className).toContain("data-copied:[&_[data-slot=copy-button-check]]:text-text-success")

    await act(async () => vi.advanceTimersByTime(1500))
    expect(buttonEl().hasAttribute("data-copied")).toBe(false)
    expect(buttonEl().getAttribute("aria-label")).toBe("Copy key")
    expect(statusEl().textContent).toBe("")
    expect(icon(buttonEl(), "copy-button-copy").classList.contains("opacity-0")).toBe(false)
    expect(classNameOf(icon(buttonEl(), "copy-button-copy"))).not.toContain("icon-leave-scale")
    expect(icon(buttonEl(), "copy-button-check").classList.contains("opacity-0")).toBe(true)
    expect(icon(buttonEl(), "copy-button-check").hasAttribute("data-copied")).toBe(false)
  })

  test("labelled button updates visible label while copied", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })

    await act(async () =>
      root.render(<CopyButton value="https://werewolf-ui.dev" iconOnly={false} label="Copy link" copiedLabel="Link copied" />)
    )
    await act(async () => {
      buttonEl().click()
    })
    expect(labelParts(buttonEl())).toEqual([
      { text: "Copy link", hidden: true },
      { text: "Link copied", hidden: false },
    ])
    await act(async () => vi.advanceTimersByTime(2000))
    expect(labelParts(buttonEl())).toEqual([
      { text: "Copy link", hidden: false },
      { text: "Link copied", hidden: true },
    ])
  })

  test("disabled prevents clipboard writes and onCopy", async () => {
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const onCopy = vi.fn()

    await act(async () => root.render(<CopyButton value="abc" disabled onCopy={onCopy} />))
    expect(buttonEl().disabled).toBe(true)
    await act(async () => {
      buttonEl().click()
    })
    expect(writeText).not.toHaveBeenCalled()
    expect(onCopy).not.toHaveBeenCalled()
  })

  test("clipboard rejection leaves state idle and skips onCopy", async () => {
    const writeText = vi.fn(async () => {
      throw new Error("Permission denied")
    })
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const onCopy = vi.fn()

    await act(async () => root.render(<CopyButton value="abc" onCopy={onCopy} />))
    await act(async () => {
      buttonEl().click()
    })
    expect(onCopy).not.toHaveBeenCalled()
    expect(buttonEl().hasAttribute("data-copied")).toBe(false)
    expect(statusEl().textContent).toBe("")
  })
})

describe("CopyButton classes and spec bindings", () => {
  test("includes hit-area extension, focus ring, transition-control, and copied success color", () => {
    for (const size of sizes) {
      const classes = new Set(copyButtonVariants({ size }).split(/\s+/))
      for (const expected of [
        "relative",
        "before:absolute",
        "before:min-h-(--size-target-min)",
        "before:min-w-(--size-target-min)",
        "focus-visible:focus-ring",
        "transition-control",
        "duration-fast",
        "ease-standard",
        "data-copied:[&_[data-slot=copy-button-check]]:text-text-success",
      ]) {
        expect(classes.has(expected), `${size}: ${expected}`).toBe(true)
      }
      expect(classes.has("transition-colors")).toBe(false)
      expect(classes.has("transition-all")).toBe(false)
    }
  })

  test("scale and stroke motion stay behind motion-safe or the icon-check-draw reduced-motion rule", () => {
    const button = dom(<CopyButton value="x" />)
    const copy = icon(button, "copy-button-copy")
    const check = icon(button, "copy-button-check")
    expect(classNameOf(copy)).toContain("motion-safe:transition-[opacity,scale]")
    expect(classNameOf(copy).split(/\s+/).includes("icon-leave-scale")).toBe(false)
    expect(classNameOf(copy).split(/\s+/).includes("motion-safe:icon-leave-scale")).toBe(false)
    expect(classNameOf(check)).toContain("icon-check-draw")
    expect(classNameOf(check)).toContain("transition-opacity")
    expect(classNameOf(check)).not.toContain("icon-leave-scale")
  })

  test("bidirectional spec-to-class token bindings match across all variants and sizes", () => {
    const tokenClassRe =
      /^(?:(?:hover|active|focus-visible|disabled|motion-safe):)*(?:bg-|text-|border-|rounded-|font-|px-|h-|gap-|shadow-|duration-|ease-|overlay-|scale-|focus-ring|before:min-|\[&_svg\]:|\[&_svg:not)/
    const structuralAllow = new Set([
      "bg-transparent",
      "border-transparent",
      "disabled:border-transparent",
      "disabled:shadow-none",
      "[&_svg]:pointer-events-none",
      "[&_svg]:shrink-0",
    ])

    for (const variant of variants) {
      for (const size of sizes) {
        const classList = copyButtonVariants({ variant, size, iconOnly: false }).split(/\s+/)
        const classes = new Set(classList)
        const bindings = bindingsFor(copyButtonSpec, { variant, size })

        const missing = bindings
          .filter((b) => !classes.has(b.className))
          .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected ${b.className})`)
        expect(missing, `${variant}/${size} missing`).toEqual([])

        const bound = new Set(bindings.map((b) => b.className))
        const unbound = classList.filter((c) => tokenClassRe.test(c) && !structuralAllow.has(c) && !bound.has(c))
        expect(unbound, `${variant}/${size} unbound`).toEqual([])
      }
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="copy-button"')
      expect(out).not.toContain("undefined")
    })
  }
})
