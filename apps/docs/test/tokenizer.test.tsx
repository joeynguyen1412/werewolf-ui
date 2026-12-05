// @vitest-environment jsdom
// Markup and token bindings, then typing in jsdom.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/tokenizer.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Tokenizer, tokenizerInputClassName, tokenizerVariants } from "@/registry/werewolf/ui/tokenizer"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const tokenizerSpec = spec as ComponentSpec
type Size = "sm" | "md" | "lg" | "xl"
const sizes = tokenizerSpec.props.size.values as Size[]

describe("Tokenizer markup", () => {
  test("a Token per value with a named remove button, then the text field", () => {
    const out = renderToStaticMarkup(<Tokenizer aria-label="Invite people" defaultValue={["ada@example.com"]} />)
    expect(out).toMatch(/^<div data-slot="tokenizer" data-size="md"/)
    expect(out).toMatch(/<span data-slot="token"[^>]*>ada@example.com<button[^>]* aria-label="Remove ada@example.com"/)
    expect(out).toMatch(/<input data-slot="tokenizer-input"[^>]* aria-label="Invite people"/)
  })

  test("the wrapping field uses container corners while its tokens keep their pill shape", () => {
    for (const size of sizes) {
      const classes = new Set(tokenizerVariants({ size }).split(/\s+/))
      expect(classes).toContain("rounded-container")
      expect(classes).not.toContain("rounded-element")
    }
    const out = renderToStaticMarkup(<Tokenizer aria-label="Tags" defaultValue={["design"]} />)
    expect(out).toMatch(/data-slot="token"[^>]*class="[^"]*rounded-full/)
  })

  test("the placeholder shows only while there are no tokens", () => {
    expect(renderToStaticMarkup(<Tokenizer aria-label="Tags" placeholder="Add a tag" />)).toContain('placeholder="Add a tag"')
    expect(renderToStaticMarkup(<Tokenizer aria-label="Tags" placeholder="Add a tag" defaultValue={["a"]} />)).not.toContain("placeholder=")
  })

  test("disabled tokens have no remove button", () => {
    expect(renderToStaticMarkup(<Tokenizer aria-label="Tags" defaultValue={["a"]} disabled />)).not.toContain("token-remove")
  })

  test("only the text field draws the ring on the box; a remove button has its own", () => {
    const classes = tokenizerVariants().split(" ")
    expect(classes).toContain("has-[input:focus-visible]:border-focus-ring")
    expect(classes).toContain("has-[input:focus-visible]:ring-accent")
    expect(classes).not.toContain("has-focus-visible:border-focus-ring")
  })

  test("the box grows from the control height as tokens wrap", () => {
    expect(sizes).toEqual(["sm", "md", "lg", "xl"])
    for (const size of sizes) {
      expect(tokenizerVariants({ size }).split(" "), size).toEqual(expect.arrayContaining(["min-h-(--size-element-" + size + ")", "flex-wrap"]))
    }
  })
})

describe("Tokenizer in the browser", () => {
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
  })

  const input = () => container.querySelector('[data-slot="tokenizer-input"]') as HTMLInputElement
  const tokens = () => [...container.querySelectorAll('[data-slot="token"]')].map((t) => t.firstChild?.textContent)
  const type = async (text: string) =>
    act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(input(), text)
      input().dispatchEvent(new Event("input", { bubbles: true }))
    })
  const key = async (k: string) =>
    act(async () => {
      input().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
    })

  test("Enter and a comma add the typed text; duplicates are not added", async () => {
    const changes: string[][] = []
    await act(async () => root.render(<Tokenizer aria-label="Tags" onValueChange={(v) => changes.push(v)} />))
    await type(" design ")
    await key("Enter")
    await type("tokens")
    await key(",")
    await type("design")
    await key("Enter")
    expect(tokens()).toEqual(["design", "tokens"])
    expect(changes).toEqual([["design"], ["design", "tokens"]])
    expect(input().value).toBe("design")
  })

  test("Backspace in the empty field removes the last token", async () => {
    await act(async () => root.render(<Tokenizer aria-label="Tags" defaultValue={["a", "b"]} />))
    await key("Backspace")
    expect(tokens()).toEqual(["a"])
  })

  test("a remove button removes its token and puts focus back in the field", async () => {
    await act(async () => root.render(<Tokenizer aria-label="Tags" defaultValue={["a", "b"]} />))
    await act(async () => (container.querySelector('[aria-label="Remove a"]') as HTMLButtonElement).click())
    expect(tokens()).toEqual(["b"])
    expect(document.activeElement).toBe(input())
  })

  test("inside a Field, a remove still puts focus back in the field", async () => {
    await act(async () => root.render(<>{renderJsx(parseJsx(tokenizerSpec.examples[0].code), { components: scopeComponents })}</>))
    await act(async () => (container.querySelector('[aria-label="Remove ada@example.com"]') as HTMLButtonElement).click())
    expect(document.activeElement).toBe(input())
  })

  test("at max the field takes no more", async () => {
    await act(async () => root.render(<Tokenizer aria-label="Tags" max={1} defaultValue={["a"]} />))
    expect(input().readOnly).toBe(true)
  })

  test("inside a form, each value is submitted under name", async () => {
    await act(async () =>
      root.render(
        <form>
          <Tokenizer aria-label="Tags" name="tags" defaultValue={["a", "b"]} />
        </form>
      )
    )
    expect(new FormData(container.querySelector("form")!).getAll("tags")).toEqual(["a", "b"])
  })
})

describe("Tokenizer matches components/tokenizer.spec.json", () => {
  test.each(sizes)("size=%s applies every bound token", (size) => {
    const byPart: Record<string, Set<string>> = {
      group: new Set(tokenizerVariants({ size }).split(" ")),
      placeholder: new Set(tokenizerInputClassName.split(" ")),
    }
    const missing = bindingsFor(tokenizerSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example labels its field", () => {
    for (const example of tokenizerSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const id = out.match(/<input data-slot="tokenizer-input"[^>]* id="([^"]+)"/)![1]
      expect(out, example.title).toContain(`for="${id}"`)
    }
  })
})

test("Tokenizer invalid sets aria-invalid on the input", () => {
  expect(renderToStaticMarkup(<Tokenizer invalid aria-label="Tags" />)).toMatch(/<input[^>]*aria-invalid="true"/)
})
