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

    const icons = [...button.querySelectorAll("svg")]
    expect(icons).toHaveLength(2)
    expect(icons[0].classList.contains("opacity-0")).toBe(false)
    expect(icons[1].classList.contains("opacity-0")).toBe(true)
  })

  test("iconOnly={false} shows the text label beside the icon", () => {
    const button = dom(<CopyButton value="npm i werewolf-ui" iconOnly={false} label="Copy command" />)
    expect(button.hasAttribute("data-icon-only")).toBe(false)
    expect(button.getAttribute("aria-label")).toBe("Copy command")
    expect(button.querySelector('[data-slot="copy-button-label"]')?.textContent).toBe("Copy command")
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

  test("writes to clipboard, cross-fades icon, announces copiedLabel, calls onCopy, and resets after timeout", async () => {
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

    const marks = [...buttonEl().querySelectorAll("svg")]
    expect(marks.map((m) => m.classList.contains("opacity-0"))).toEqual([true, false])
    expect(buttonEl().querySelector('[data-slot="copy-button-icon"]')!.className).toContain("*:transition-opacity")

    await act(async () => vi.advanceTimersByTime(1500))
    expect(buttonEl().hasAttribute("data-copied")).toBe(false)
    expect(buttonEl().getAttribute("aria-label")).toBe("Copy key")
    expect(statusEl().textContent).toBe("")
    expect([...buttonEl().querySelectorAll("svg")].map((m) => m.classList.contains("opacity-0"))).toEqual([false, true])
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
    expect(buttonEl().querySelector('[data-slot="copy-button-label"]')?.textContent).toBe("Link copied")
    await act(async () => vi.advanceTimersByTime(2000))
    expect(buttonEl().querySelector('[data-slot="copy-button-label"]')?.textContent).toBe("Copy link")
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
        "data-copied:[&_svg]:text-text-success",
      ]) {
        expect(classes.has(expected), `${size}: ${expected}`).toBe(true)
      }
      expect(classes.has("transition-colors")).toBe(false)
      expect(classes.has("transition-all")).toBe(false)
    }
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
