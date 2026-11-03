// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/message-actions.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { MessageActions, messageActionsReactionClassName } from "@/registry/werewolf/ui/message-actions"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const actionsSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const press = (element: Element, key: string) => element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }))
const noop = () => {}

describe("MessageActions", () => {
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
    document.body.innerHTML = ""
  })

  const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('[role="toolbar"] button')]

  test("is a named toolbar that shows only the actions with a handler, in order", () => {
    const all = dom(<MessageActions onReact={noop} onReply={noop} onForward={noop} onPinnedChange={noop} onSelect={noop} />)
    const toolbar = all.querySelector('[role="toolbar"]')!
    expect(toolbar.getAttribute("aria-label")).toBe("Message actions")
    expect([...toolbar.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual(["React", "Reply", "Forward", "Pin", "Select"])
    const some = dom(<MessageActions onReply={noop} onSelect={noop} />)
    expect([...some.querySelectorAll("button")].map((b) => b.getAttribute("aria-label"))).toEqual(["Reply", "Select"])
  })

  test("Pin is a toggle: pressed and filled while pinned, and reports the new state", async () => {
    const changes: boolean[] = []
    await act(async () => root.render(<MessageActions pinned onPinnedChange={(p) => changes.push(p)} />))
    const pin = buttons()[0]
    expect(pin.getAttribute("aria-pressed")).toBe("true")
    // Both pins are mounted and cross-fade; only the filled one shows while pinned.
    const shown = [...pin.querySelectorAll("svg")].filter((svg) => !svg.classList.contains("opacity-0"))
    expect(shown).toHaveLength(1)
    expect(shown[0].getAttribute("class")).toContain("tabler-icon-pin-filled")
    await act(async () => pin.click())
    expect(changes).toEqual([false])
  })

  test("one button is in the tab order and the arrow keys move along the toolbar, wrapping", async () => {
    await act(async () => root.render(<MessageActions onReply={noop} onForward={noop} onSelect={noop} />))
    expect(buttons().map((b) => b.tabIndex)).toEqual([0, -1, -1])
    buttons()[0].focus()
    await act(async () => press(buttons()[0], "ArrowRight"))
    expect(document.activeElement).toBe(buttons()[1])
    expect(buttons().map((b) => b.tabIndex)).toEqual([-1, 0, -1])
    await act(async () => press(buttons()[1], "End"))
    expect(document.activeElement).toBe(buttons()[2])
    await act(async () => press(buttons()[2], "ArrowRight"))
    expect(document.activeElement).toBe(buttons()[0])
    await act(async () => press(buttons()[0], "ArrowLeft"))
    expect(document.activeElement).toBe(buttons()[2])
  })

  test("your own controls join the toolbar and its arrow keys", async () => {
    await act(async () =>
      root.render(
        <MessageActions onReply={noop}>
          <button type="button">More</button>
        </MessageActions>
      )
    )
    expect(buttons().map((b) => b.textContent || b.getAttribute("aria-label"))).toEqual(["Reply", "More"])
    buttons()[0].focus()
    await act(async () => press(buttons()[0], "ArrowRight"))
    expect(document.activeElement?.textContent).toBe("More")
  })

  test("React opens the quick reactions; one picks and closes, More reactions opens the emoji picker", async () => {
    const picked: string[] = []
    await act(async () => root.render(<MessageActions onReact={(e) => picked.push(e)} quickReactions={["👍", "🎉"]} />))
    const react = buttons()[0]
    await act(async () => react.click())
    const quick = document.querySelector('[data-slot="message-actions-quick"]')!
    expect(quick.getAttribute("aria-label")).toBe("Quick reactions")
    const options = [...quick.querySelectorAll<HTMLButtonElement>("button")]
    expect(options.map((b) => b.getAttribute("aria-label"))).toEqual(["thumbs up", "party popper", "More reactions"])
    await act(async () => options[1].click())
    expect(picked).toEqual(["🎉"])
    expect(document.querySelector('[data-slot="message-actions-quick"]')).toBeNull()
    await act(async () => react.click())
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="More reactions"]')!.click())
    const picker = document.querySelector('[data-slot="emoji-picker"]')!
    expect(picker).not.toBeNull()
    const frequent = picker.querySelector('[data-section="frequent"]')!
    expect([...frequent.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["👍", "🎉"])
    await act(async () => picker.querySelector<HTMLButtonElement>('[aria-label="red heart"]')!.click())
    expect(picked).toEqual(["🎉", "❤️"])
    expect(document.querySelector('[data-slot="emoji-picker"]')).toBeNull()
  })

  test("labels translate every name, the picker's included", async () => {
    await act(async () =>
      root.render(
        <MessageActions
          onReact={noop}
          onReply={noop}
          labels={{ toolbar: "Thao tác tin nhắn", react: "Bày tỏ cảm xúc", reply: "Trả lời", moreReactions: "Thêm cảm xúc", emojiPicker: { picker: "Biểu tượng cảm xúc" } }}
        />
      )
    )
    expect(container.querySelector('[role="toolbar"]')?.getAttribute("aria-label")).toBe("Thao tác tin nhắn")
    expect(buttons().map((b) => b.getAttribute("aria-label"))).toEqual(["Bày tỏ cảm xúc", "Trả lời"])
    await act(async () => buttons()[0].click())
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="Thêm cảm xúc"]')!.click())
    expect(document.querySelector('[data-slot="emoji-picker"]')?.getAttribute("aria-label")).toBe("Biểu tượng cảm xúc")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<MessageActions onReply={noop} />)
    const root = out.querySelector('[data-slot="message-actions"]')!
    for (const binding of bindingsFor(actionsSpec, {})) {
      const classes = binding.part === "root" ? [...root.classList] : messageActionsReactionClassName.split(" ")
      expect(classes, `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toContain(binding.className)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="message-actions"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview code declares every handler it passes", () => {
    const defaults = defaultValues(controlsFor(actionsSpec))
    const code = previewCode(previewTree(actionsSpec, { ...defaults, more: true }))
    for (const name of ["addReaction", "replyToMessage", "forwardMessage", "setPinned", "startSelection"]) expect(code).toContain(`const ${name} = `)
    expect(code).toContain("<DropdownMenu>")
    const vi = previewCode(previewTree(actionsSpec, defaults, "vi"), "vi")
    expect(vi).toContain("labels={messageActionsLabelsVi}")
    expect(vi).toContain("const messageActionsLabelsVi = {")
  })
})
