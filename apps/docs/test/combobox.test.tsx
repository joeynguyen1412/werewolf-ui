// @vitest-environment jsdom
// Markup and token bindings, then typing and the keyboard in jsdom. Checklist: WAI-ARIA APG combobox with list
// autocomplete.
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest"

import { expectEscapeRestoresFocus, expectListNavigation } from "./helpers/keyboard"
import spec from "../../../components/combobox.spec.json"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { scopeComponents } from "@/lib/example-scope"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { inputGroupVariants, inputInGroupClassName } from "@/registry/werewolf/ui/input"
import { selectContentClassName, selectIndicatorClassName, selectLabelClassName } from "@/registry/werewolf/ui/select"
import { Combobox, ComboboxGroup, ComboboxItem, comboboxEmptyClassName, comboboxItemClassName } from "@/registry/werewolf/ui/combobox"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const comboboxSpec = spec as ComponentSpec
type Size = "sm" | "md" | "lg" | "xl"
const sizes = comboboxSpec.props.size.values as Size[]

function Fruits(props: Partial<React.ComponentProps<typeof Combobox>>) {
  return (
    <Combobox aria-label="Fruit" emptyText="No fruit found." {...props}>
      <ComboboxItem value="apricot">Apricot</ComboboxItem>
      <ComboboxItem value="banana" disabled>
        Banana
      </ComboboxItem>
      <ComboboxItem value="cherry">Cherry</ComboboxItem>
      <ComboboxGroup heading="Citrus">
        <ComboboxItem value="lemon">Lemon</ComboboxItem>
      </ComboboxGroup>
    </Combobox>
  )
}

describe("Combobox markup", () => {
  test("a closed combobox field that shows the picked option's text", () => {
    const out = renderToStaticMarkup(<Fruits defaultValue="cherry" />)
    expect(out).toMatch(/<input role="combobox" data-slot="combobox-input" aria-expanded="false" aria-controls="[^"]+" aria-autocomplete="list"/)
    expect(out).toContain('value="Cherry"')
    expect(out).not.toContain('role="listbox"')
  })

  test("with name, a hidden input carries the picked value", () => {
    expect(renderToStaticMarkup(<Fruits name="fruit" defaultValue="apricot" />)).toContain('<input type="hidden" name="fruit" value="apricot"/>')
  })
})

describe("Combobox in the browser", () => {
  let container: HTMLDivElement
  let root: Root

  beforeAll(() => {
    // jsdom has no layout; the floating list only needs these to exist.
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Element.prototype.scrollIntoView ??= () => {}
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

  const input = () => container.querySelector('[role="combobox"]') as HTMLInputElement
  const options = () => [...document.querySelectorAll('[role="option"]')] as HTMLElement[]
  const active = () => document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.textContent
  const key = async (k: string) =>
    act(async () => {
      input().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }))
    })
  const type = async (text: string) =>
    act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
      setter.call(input(), text)
      input().dispatchEvent(new Event("input", { bubbles: true }))
    })

  test("shared keyboard behaviors: arrows move the active option without wrapping, and Escape closes with focus kept", async () => {
    await act(async () => root.render(<Fruits />))
    await act(async () => input().focus())
    await key("ArrowDown")
    const enabledOptions = () => options().filter((option) => option.getAttribute("aria-disabled") !== "true")
    await expectListNavigation(input(), enabledOptions, { homeEnd: false })
    await key("Escape")
    await expectEscapeRestoresFocus(input(), () => key("ArrowDown"), () => document.querySelector('[role="listbox"]'))
  })

  test("the menu fits a short viewport and updates its limit when the viewport resizes", async () => {
    const previousHeight = window.innerHeight
    await act(async () => root.render(<Fruits />))
    const box = container.querySelector('[data-slot="combobox"]')!
    const bounds = vi.spyOn(box, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 226, 216, 28))
    try {
      Object.defineProperty(window, "innerHeight", { value: 480, configurable: true })
      await key("ArrowDown")
      const content = document.querySelector<HTMLElement>('[data-slot="combobox-content"]')!
      expect(content.style.getPropertyValue("--combobox-available-height")).toBe("214px")
      Object.defineProperty(window, "innerHeight", { value: 900, configurable: true })
      await act(async () => window.dispatchEvent(new Event("resize")))
      expect(content.style.getPropertyValue("--combobox-available-height")).toBe("634px")
      await key("Escape")
      expect(document.querySelector('[data-slot="combobox-content"]')).toBeNull()
    } finally {
      bounds.mockRestore()
      Object.defineProperty(window, "innerHeight", { value: previousHeight, configurable: true })
    }
  })

  test("ArrowDown opens the list with focus kept in the field; the arrows skip a disabled option", async () => {
    await act(async () => root.render(<Fruits />))
    await act(async () => input().focus())
    await key("ArrowDown")
    expect(input().getAttribute("aria-expanded")).toBe("true")
    expect(document.activeElement).toBe(input())
    expect(active()).toBe("Apricot")
    await key("ArrowDown")
    expect(active()).toBe("Cherry")
  })

  test("the Enter that ends a composition after compositionend, as Safari sends it, picks nothing", async () => {
    const picked: string[] = []
    await act(async () => root.render(<Fruits onValueChange={(v) => picked.push(v)} />))
    await type("che")
    await act(async () => {
      input().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "che" }))
      input().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }))
    })
    expect(picked).toEqual([])
    expect(input().getAttribute("aria-expanded")).toBe("true")
    await key("Enter")
    expect(picked).toEqual(["cherry"])
  })

  test("the app's focus and mouse handlers still run, and focus an app moves away is not taken back", async () => {
    const elsewhere = document.body.appendChild(document.createElement("button"))
    const calls: string[] = []
    await act(async () =>
      root.render(
        <Fruits
          defaultValue="cherry"
          onMouseDown={() => calls.push("down")}
          onMouseUp={() => calls.push("up")}
          onBlur={() => calls.push("blur")}
          onFocus={() => {
            calls.push("focus")
            elsewhere.focus()
          }}
        />,
      ),
    )
    await act(async () => {
      for (const type of ["mousedown", "mouseup"]) input().dispatchEvent(new MouseEvent(type, { bubbles: true }))
      input().focus()
    })
    expect(calls).toEqual(["down", "up", "focus", "blur"])
    expect(document.activeElement).toBe(elsewhere)
    elsewhere.remove()
  })

  test("typing filters the options and highlights the first match; Enter picks it", async () => {
    const picked: string[] = []
    await act(async () => root.render(<Fruits onValueChange={(v) => picked.push(v)} />))
    await type("e")
    expect(options().map((o) => o.textContent)).toEqual(["Cherry", "Lemon"])
    expect(active()).toBe("Cherry")
    await key("ArrowDown")
    await key("Enter")
    expect(picked).toEqual(["lemon"])
    expect(input().value).toBe("Lemon")
    expect(input().getAttribute("aria-expanded")).toBe("false")
  })

  test("inside a Field, a press on the field focuses it: the Field's ref and the combobox's own both reach the input", async () => {
    await act(async () => root.render(<>{renderJsx(parseJsx(comboboxSpec.examples[0].code), { components: scopeComponents })}</>))
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true })
    input().dispatchEvent(down)
    expect(down.defaultPrevented).toBe(false)
  })

  test("no match shows emptyText", async () => {
    await act(async () => root.render(<Fruits />))
    await type("kiwi")
    expect(options()).toHaveLength(0)
    expect(document.querySelector('[data-slot="combobox-empty"]')!.textContent).toBe("No fruit found.")
  })

  test("Escape closes the list and puts back the picked option's text", async () => {
    await act(async () => root.render(<Fruits defaultValue="apricot" />))
    await type("ch")
    await key("Escape")
    expect(input().getAttribute("aria-expanded")).toBe("false")
    expect(input().value).toBe("Apricot")
  })

  test("a press on an option picks it; the picked option is selected and grouped options are named by their heading", async () => {
    await act(async () => root.render(<Fruits defaultValue="lemon" />))
    await key("ArrowDown")
    expect(options().find((o) => o.textContent === "Lemon")!.getAttribute("aria-selected")).toBe("true")
    expect(document.querySelector('[role="group"]')!.getAttribute("aria-label")).toBe("Citrus")
    await act(async () => options()[0].click())
    expect(input().value).toBe("Apricot")
  })
})

describe("Combobox matches components/combobox.spec.json", () => {
  test.each(sizes)("size=%s applies every bound token", (size) => {
    const group = new Set(inputGroupVariants({ size }).split(" "))
    const byPart: Record<string, Set<string>> = {
      group,
      groupIcon: group,
      placeholder: new Set(inputInGroupClassName.split(" ")),
      content: new Set(selectContentClassName.split(" ")),
      item: new Set(comboboxItemClassName.split(" ")),
      indicator: new Set(selectIndicatorClassName.split(" ")),
      groupLabel: new Set(selectLabelClassName.split(" ")),
      empty: new Set(comboboxEmptyClassName.split(" ")),
    }
    const missing = bindingsFor(comboboxSpec, { size })
      .filter((b) => !byPart[b.part]?.has(b.className))
      .map((b) => `${b.scope} ${b.part}.${b.property} = ${b.token} (expected class ${b.className})`)
    expect(missing).toEqual([])
  })

  test("every example labels its field", () => {
    for (const example of comboboxSpec.examples) {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents })}</>)
      const id = out.match(/<input role="combobox"[^>]* id="([^"]+)"/)![1]
      expect(out, example.title).toContain(`for="${id}"`)
    }
  })
})

// Type check only (tsc): the list always has something to say when nothing matches.
export function ComboboxNeedsEmptyText() {
  return (
    <>
      {/* @ts-expect-error emptyText is required */}
      <Combobox aria-label="Fruit">
        <ComboboxItem value="apricot">Apricot</ComboboxItem>
      </Combobox>
    </>
  )
}

test("Combobox invalid sets aria-invalid on the input", () => {
  const out = renderToStaticMarkup(
    <Combobox invalid aria-label="Fruit" emptyText="None">
      <ComboboxItem value="pear">Pear</ComboboxItem>
    </Combobox>
  )
  expect(out).toMatch(/<input[^>]*aria-invalid="true"/)
})
