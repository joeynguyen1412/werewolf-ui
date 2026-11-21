// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/code-block.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { CodeBlock, highlightCode, type CodeBlockHighlighter } from "@/registry/werewolf/ui/code-block"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const codeSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)
const slots = (root: ParentNode, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const sample = "const a = 1\nconst b = \"two\"\n\n// done"

let root: Root | undefined
let container: HTMLDivElement | undefined
async function mount(node: React.ReactElement) {
  container = document.createElement("div")
  document.body.append(container)
  root = createRoot(container)
  await act(async () => root!.render(node))
  return container
}
afterEach(async () => {
  if (root) await act(async () => root!.unmount())
  container?.remove()
  root = undefined
  vi.useRealTimers()
})

describe("CodeBlock", () => {
  test("a header with the file name and language names the code region, once", () => {
    const out = dom(<CodeBlock code={sample} filename="app/page.tsx" language="tsx" />)
    const figure = slot(out, "code-block")!
    expect(figure.tagName).toBe("FIGURE")
    const caption = slot(out, "code-block-header")!
    expect(caption.tagName).toBe("FIGCAPTION")
    expect(figure.hasAttribute("aria-labelledby")).toBe(false)
    const id = slot(out, "code-block-content")!.getAttribute("aria-labelledby")!
    expect(out.querySelector(`[id="${id}"]`)?.textContent).toBe("app/page.tsxtsx")
    expect(slot(out, "code-block-filename")?.textContent).toBe("app/page.tsx")
    expect(slot(out, "code-block-language")?.textContent).toBe("tsx")
  })

  test("showLanguage={false} hides the language; with nothing to show there is no header", () => {
    const out = dom(<CodeBlock code={sample} language="tsx" showLanguage={false} />)
    expect(slot(out, "code-block-header")).toBeNull()
    expect(slot(out, "code-block")!.hasAttribute("aria-labelledby")).toBe(false)
    expect(slot(out, "code-block-actions")!.className).toContain("absolute")
  })

  test("one line per line of code, a trailing newline adds none", () => {
    const out = dom(<CodeBlock code={`${sample}\n`} />)
    const lines = slots(out, "code-block-line")
    expect(lines).toHaveLength(4)
    expect(lines.map((l) => l.textContent)).toEqual(["const a = 1", 'const b = "two"', "", "// done"])
    expect(slot(out, "code-block-line-number")).toBeNull()
  })

  test("line numbers start at startLine, are hidden from screen readers, and mark highlighted lines", () => {
    const out = dom(<CodeBlock code={sample} showLineNumbers startLine={9} highlightLines={[10]} />)
    const numbers = slots(out, "code-block-line-number")
    expect(numbers.map((n) => n.textContent)).toEqual(["9", "10", "11", "12"])
    for (const n of numbers) expect(n.getAttribute("aria-hidden")).toBe("true")
    expect(numbers[0].style.minWidth).toBe("2ch")
    const lines = slots(out, "code-block-line")
    expect(lines.map((l) => l.hasAttribute("data-highlighted"))).toEqual([false, true, false, false])
  })

  test("the built-in highlighter colors with text tokens and keeps the text", () => {
    const lines = highlightCode('const x = "a"\n// note', "ts")
    expect(lines).toHaveLength(2)
    expect(lines.map((l) => l.map((t) => t.text).join(""))).toEqual(['const x = "a"', "// note"])
    expect(lines[0].find((t) => t.text === "const")?.className).toBe("text-text-purple")
    expect(lines[0].find((t) => t.text === '"a"')?.className).toBe("text-text-green")
    expect(lines[1][0].className).toContain("text-text-secondary")
    // A block comment across lines is split per line.
    const block = highlightCode("/* a\nb */ x", "js")
    expect(block.map((l) => l.map((t) => t.text).join(""))).toEqual(["/* a", "b */ x"])
    expect(block[1][0].className).toContain("text-text-secondary")
    // An unknown language is plain.
    expect(highlightCode("SELECT 1", "sql")).toEqual([[{ text: "SELECT 1" }]])
    for (const lang of ["json", "css", "html", "bash"]) expect(highlightCode("a", lang)).toHaveLength(1)
  })

  test("highlight={false} is plain text and a function plugs in another highlighter", () => {
    const plain = dom(<CodeBlock code="const a = 1" language="ts" highlight={false} />)
    expect(slot(plain, "code-block-line")!.querySelector("[class*=\"text-text-purple\"]")).toBeNull()
    const custom: CodeBlockHighlighter = (code) => code.split("\n").map((text) => [{ text, className: "text-text-red" }])
    const out = dom(<CodeBlock code={"a\nb"} highlight={custom} />)
    expect(out.querySelectorAll(".text-text-red")).toHaveLength(2)
  })

  test("long lines scroll in a focusable pre, or wrap", () => {
    const scroll = dom(<CodeBlock code={sample} />)
    const pre = slot(scroll, "code-block-content")!
    expect(pre.tagName).toBe("PRE")
    expect(pre.getAttribute("tabindex")).toBe("0")
    expect(slot(scroll, "code-block")!.getAttribute("data-wrap")).toBe("false")
    const wrapped = dom(<CodeBlock code={sample} defaultWrap />)
    expect(slot(wrapped, "code-block-content")!.hasAttribute("tabindex")).toBe(false)
    expect(slot(wrapped, "code-block")!.getAttribute("data-wrap")).toBe("true")
    const tall = dom(<CodeBlock code={sample} defaultWrap maxHeight="160px" />)
    expect(slot(tall, "code-block-content")!.getAttribute("tabindex")).toBe("0")
    expect(slot(tall, "code-block-content")!.style.maxHeight).toBe("160px")
  })

  test("copy writes the code, says Copied for two seconds and calls onCopy", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(async () => {})
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const onCopy = vi.fn()
    const out = await mount(<CodeBlock code={sample} language="ts" onCopy={onCopy} />)
    const button = slot(out, "code-block-copy")!
    expect(button.getAttribute("aria-label")).toBe("Copy code")
    await act(async () => button.click())
    expect(writeText).toHaveBeenCalledWith(sample)
    expect(onCopy).toHaveBeenCalledWith(sample)
    expect(button.getAttribute("aria-label")).toBe("Copied")
    expect(button.hasAttribute("data-copied")).toBe(true)
    expect(slot(out, "code-block-status")!.textContent).toBe("Copied")
    // The three marks stay mounted and cross-fade: only the check is shown now.
    const marks = [...button.querySelectorAll("svg")]
    expect(marks).toHaveLength(3)
    expect(marks.map((m) => m.classList.contains("opacity-0"))).toEqual([true, false, true])
    expect(button.querySelector("span")!.className).toContain("*:transition-opacity")
    await act(async () => vi.advanceTimersByTime(2000))
    expect([...button.querySelectorAll("svg")].map((m) => m.classList.contains("opacity-0"))).toEqual([false, true, true])
    expect(button.getAttribute("aria-label")).toBe("Copy code")
    expect(slot(out, "code-block-status")!.textContent).toBe("")
  })

  test("a blocked clipboard says Couldn't copy for two seconds and skips onCopy", async () => {
    vi.useFakeTimers()
    const writeText = vi.fn(async () => {
      throw new Error("denied")
    })
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    const onCopy = vi.fn()
    const out = await mount(<CodeBlock code={sample} onCopy={onCopy} />)
    const button = slot(out, "code-block-copy")!
    await act(async () => button.click())
    expect(onCopy).not.toHaveBeenCalled()
    expect(button.getAttribute("aria-label")).toBe("Couldn't copy")
    expect(button.hasAttribute("data-copy-failed")).toBe(true)
    expect(slot(out, "code-block-status")!.textContent).toBe("Couldn't copy")
    await act(async () => vi.advanceTimersByTime(2000))
    expect(button.getAttribute("aria-label")).toBe("Copy code")
    expect(slot(out, "code-block-status")!.textContent).toBe("")
  })

  test("the scroller is a named region: the header names it, or the region label", () => {
    const named = dom(<CodeBlock code={sample} filename="app/page.tsx" />)
    const pre = slot(named, "code-block-content")!
    expect(pre.getAttribute("role")).toBe("region")
    const id = pre.getAttribute("aria-labelledby")!
    expect(named.querySelector(`[id="${id}"]`)!.textContent).toContain("app/page.tsx")
    const bare = dom(<CodeBlock code={sample} labels={{ region: "Lệnh" }} />)
    expect(slot(bare, "code-block-content")!.getAttribute("aria-label")).toBe("Lệnh")
  })

  test("a highlighted line has an info bar and words for screen readers, not color alone", () => {
    const out = dom(<CodeBlock code={sample} highlightLines={[2]} />)
    const line = out.querySelectorAll('[data-slot="code-block-line"]')[1]
    expect(line.className).toContain("data-highlighted:border-border-info")
    expect(line.className).toContain("border-s-2")
    expect(line.querySelector(".sr-only")!.textContent).toBe(" (highlighted)")
    expect(out.querySelectorAll('[data-slot="code-block-line"]')[0].querySelector(".sr-only")).toBeNull()
  })

  test("floating buttons keep clear of the code through the scroller's end padding", () => {
    const classes = (node: React.ReactElement) => slot(dom(node), "code-block-content")!.className.split(" ")
    const one = classes(<CodeBlock code={sample} />)
    expect(one).toContain("pe-3xl")
    expect(one).not.toContain("pe-xs")
    expect(classes(<CodeBlock code={sample} showWrapButton />)).toContain("pe-4xl")
    const header = classes(<CodeBlock code={sample} filename="a.ts" />)
    expect(header).not.toContain("pe-3xl")
  })

  test("the wrap toggle is a pressed button, controlled or not", async () => {
    const onWrapChange = vi.fn()
    const out = await mount(<CodeBlock code={sample} showWrapButton onWrapChange={onWrapChange} labels={{ wrap: "Xuống dòng" }} />)
    const toggle = slot(out, "code-block-wrap")!
    expect(toggle.getAttribute("aria-label")).toBe("Xuống dòng")
    expect(toggle.getAttribute("aria-pressed")).toBe("false")
    await act(async () => toggle.click())
    expect(toggle.getAttribute("aria-pressed")).toBe("true")
    expect(onWrapChange).toHaveBeenLastCalledWith(true)
    expect(slot(out, "code-block")!.getAttribute("data-wrap")).toBe("true")
  })

  test("a controlled wrap only changes through the prop", async () => {
    const out = await mount(<CodeBlock code={sample} showWrapButton wrap={false} />)
    await act(async () => slot(out, "code-block-wrap")!.click())
    expect(slot(out, "code-block-wrap")!.getAttribute("aria-pressed")).toBe("false")
  })

  test("showCopyButton={false} with no header renders no actions", () => {
    const out = dom(<CodeBlock code={sample} showCopyButton={false} />)
    expect(slot(out, "code-block-actions")).toBeNull()
  })

  test("every token binding in the spec appears as a class on its part", () => {
    for (const selection of [{}, { variant: "surface", size: "sm" }, { variant: "plain", size: "lg" }] as Record<string, string>[]) {
      const props = selection as { variant?: "default" | "surface" | "plain"; size?: "sm" | "md" | "lg" }
      const out = dom(<CodeBlock code={sample} filename="a.ts" language="ts" showLineNumbers highlightLines={[1]} {...props} />)
      const parts: Record<string, string> = {
        root: "code-block",
        header: "code-block-header",
        name: "code-block-filename",
        label: "code-block-language",
        actions: "code-block-actions",
        content: "code-block-content",
        line: "code-block-line",
        lineNumber: "code-block-line-number",
      }
      for (const binding of bindingsFor(codeSpec, selection)) {
        if (binding.part === "copyIcon") continue
        expect(slot(out, parts[binding.part])?.classList.contains(binding.className), `${JSON.stringify(selection)} ${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
      }
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="code-block"')
      expect(out).not.toContain("undefined")
    })
  }
})
