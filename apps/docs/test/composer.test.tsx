// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/composer.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Composer } from "@/registry/werewolf/ui/composer"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const composerSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

const setValue = valueSetter()
function valueSetter() {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!
  return (textarea: HTMLTextAreaElement, value: string) => {
    set.call(textarea, value)
    textarea.dispatchEvent(new Event("input", { bubbles: true }))
  }
}
const press = (element: Element, init: KeyboardEventInit) =>
  element.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init }))

describe("Composer", () => {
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

  const textarea = () => container.querySelector("textarea")!
  const sendButton = () => container.querySelector<HTMLButtonElement>('button[type="submit"]')

  test("is a form with a one-line text field named by its label and a send button", () => {
    const out = dom(<Composer label="Message" placeholder="Write a message" />)
    expect(out.querySelector("form")?.getAttribute("data-slot")).toBe("composer")
    const field = out.querySelector("textarea")!
    expect(field.getAttribute("aria-label")).toBe("Message")
    expect(field.getAttribute("rows")).toBe("1")
    expect(field.getAttribute("enterkeyhint")).toBe("send")
    const send = out.querySelector('button[type="submit"]')!
    expect(send.getAttribute("aria-label")).toBe("Send")
    expect(send.getAttribute("aria-disabled")).toBe("true")
  })

  test("Enter sends the text, clears it and keeps focus; Shift+Enter does not", async () => {
    const sent: string[] = []
    await act(async () => root.render(<Composer label="Message" onSubmit={(text) => sent.push(text)} />))
    textarea().focus()
    await act(async () => setValue(textarea(), "Hello"))
    expect(sendButton()?.hasAttribute("aria-disabled")).toBe(false)
    await act(async () => press(textarea(), { key: "Enter", shiftKey: true }))
    expect(sent).toEqual([])
    await act(async () => press(textarea(), { key: "Enter" }))
    expect(sent).toEqual(["Hello"])
    expect(textarea().value).toBe("")
    expect(document.activeElement).toBe(textarea())
  })

  test("Enter that confirms an input method's text never sends", async () => {
    const sent: string[] = []
    await act(async () => root.render(<Composer label="Message" defaultValue="Xin chào" onSubmit={(text) => sent.push(text)} />))
    await act(async () => press(textarea(), { key: "Enter", isComposing: true }))
    expect(sent).toEqual([])
  })

  test("blank text is not sent, unless canSubmit allows it", async () => {
    const sent: string[] = []
    await act(async () => root.render(<Composer label="Message" defaultValue="   " onSubmit={(text) => sent.push(text)} />))
    await act(async () => press(textarea(), { key: "Enter" }))
    await act(async () => sendButton()!.click())
    expect(sent).toEqual([])
    await act(async () => root.render(<Composer key="attachments" canSubmit label="Message" defaultValue="" onSubmit={(text) => sent.push(text)} />))
    await act(async () => sendButton()!.click())
    expect(sent).toEqual([""])
  })

  test("the send button sends", async () => {
    const sent: string[] = []
    await act(async () => root.render(<Composer label="Message" defaultValue="Hi" onSubmit={(text) => sent.push(text)} />))
    await act(async () => sendButton()!.click())
    expect(sent).toEqual(["Hi"])
  })

  test("submitOnEnter false makes Enter a new line", async () => {
    const sent: string[] = []
    await act(async () => root.render(<Composer submitOnEnter={false} label="Message" defaultValue="Hi" onSubmit={(text) => sent.push(text)} />))
    expect(textarea().getAttribute("enterkeyhint")).toBe("enter")
    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })
    await act(async () => textarea().dispatchEvent(event))
    expect(event.defaultPrevented).toBe(false)
    expect(sent).toEqual([])
  })

  test("a controlled composer reports changes and leaves clearing to the caller", async () => {
    const changes: string[] = []
    const sent: string[] = []
    await act(async () => root.render(<Composer label="Message" value="Draft" onValueChange={(v) => changes.push(v)} onSubmit={(text) => sent.push(text)} />))
    await act(async () => setValue(textarea(), "Draft 2"))
    expect(changes).toEqual(["Draft 2"])
    await act(async () => press(textarea(), { key: "Enter" }))
    expect(sent).toEqual(["Draft"])
    expect(textarea().value).toBe("Draft")
  })

  test("pending with onStop turns send into stop, and nothing is sent", async () => {
    let stopped = 0
    const sent: string[] = []
    await act(async () => root.render(<Composer pending label="Message" defaultValue="Next" onStop={() => (stopped += 1)} onSubmit={(t) => sent.push(t)} labels={{ stop: "Dừng" }} />))
    expect(sendButton()).toBeNull()
    const stop = container.querySelector<HTMLButtonElement>('button[aria-label="Dừng"]')!
    expect(stop.getAttribute("type")).toBe("button")
    await act(async () => stop.click())
    expect(stopped).toBe(1)
    await act(async () => press(textarea(), { key: "Enter" }))
    expect(sent).toEqual([])
  })

  test("pending without onStop keeps a send button that does nothing", () => {
    const out = dom(<Composer pending label="Message" defaultValue="Next" />)
    expect(out.querySelector('button[type="submit"]')?.getAttribute("aria-disabled")).toBe("true")
  })

  test("disabled locks the field and marks the box", () => {
    const out = dom(<Composer disabled label="Message" />)
    expect(slot(out, "composer")?.hasAttribute("data-disabled")).toBe(true)
    expect(out.querySelector("textarea")?.hasAttribute("disabled")).toBe(true)
    expect(out.querySelector('button[type="submit"]')?.hasAttribute("disabled")).toBe(true)
    expect(slot(out, "composer")?.classList.contains("data-disabled:text-text-disabled")).toBe(true)
  })

  test("attachments sit above the text and actions at the start of the toolbar", () => {
    const out = dom(<Composer label="Message" attachments={<span>brief.pdf</span>} actions={<button type="button">Attach</button>} />)
    const box = slot(out, "composer")!
    expect([...box.children].map((child) => child.getAttribute("data-slot"))).toEqual(["reveal", "composer-input", "composer-toolbar"])
    expect(slot(box.firstElementChild!, "composer-attachments")).not.toBeNull()
    expect(slot(out, "composer-actions")?.textContent).toBe("Attach")
  })

  test("a reply bar names the message answered, describes the field and can be canceled", async () => {
    let canceled = 0
    await act(async () =>
      root.render(<Composer label="Message" replyTo={{ author: "Linh Tran", text: "See you at 3?" }} onCancelReply={() => (canceled += 1)} labels={{ cancelReply: "Hủy trả lời" }} />)
    )
    const bar = container.querySelector('[data-slot="composer-reply"]')!
    expect(bar.textContent).toBe("Replying to Linh TranSee you at 3?")
    const describedBy = textarea().getAttribute("aria-describedby")!
    expect(document.getElementById(describedBy)?.textContent).toBe("Replying to Linh TranSee you at 3?")
    const cancel = container.querySelector<HTMLButtonElement>('button[aria-label="Hủy trả lời"]')!
    await act(async () => cancel.click())
    expect(canceled).toBe(1)
    const box = container.querySelector('[data-slot="composer"]')!
    expect(box.firstElementChild?.contains(bar)).toBe(true)
  })

  test("onTypingChange fires once when typing starts and once when it stops", async () => {
    vi.useFakeTimers()
    try {
      const events: boolean[] = []
      await act(async () => root.render(<Composer label="Message" typingTimeout={1000} onTypingChange={(t) => events.push(t)} onSubmit={() => {}} />))
      await act(async () => setValue(textarea(), "H"))
      await act(async () => setValue(textarea(), "He"))
      await act(async () => setValue(textarea(), "Hey"))
      expect(events).toEqual([true])
      await act(async () => vi.advanceTimersByTime(999))
      expect(events).toEqual([true])
      await act(async () => vi.advanceTimersByTime(1))
      expect(events).toEqual([true, false])
      await act(async () => setValue(textarea(), "Hey you"))
      expect(events).toEqual([true, false, true])
      await act(async () => press(textarea(), { key: "Enter" }))
      expect(events).toEqual([true, false, true, false])
      await act(async () => setValue(textarea(), "a"))
      await act(async () => setValue(textarea(), ""))
      expect(events).toEqual([true, false, true, false, true, false])
      await act(async () => setValue(textarea(), "b"))
      await act(async () => textarea().dispatchEvent(new FocusEvent("focusout", { bubbles: true })))
      expect(events.at(-1)).toBe(false)
      await act(async () => setValue(textarea(), "c"))
      await act(async () => root.render(<></>))
      expect(events.at(-1)).toBe(false)
      expect(events.filter((e) => e).length).toBe(events.filter((e) => !e).length)
    } finally {
      vi.useRealTimers()
    }
  })

  test("no reply bar and no description without replyTo", () => {
    const out = dom(<Composer label="Message" />)
    expect(out.querySelector('[data-slot="composer-reply"]')).toBeNull()
    expect(out.querySelector("textarea")?.hasAttribute("aria-describedby")).toBe(false)
  })

  test("the focus halo follows the text field only", () => {
    const box = slot(dom(<Composer label="Message" />), "composer")!
    expect(box.className).toContain("has-[textarea:focus-visible]:ring-4")
    expect(box.className).toContain("has-[textarea:focus-visible]:ring-border")
    expect(box.className).not.toContain("has-focus-visible:")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<Composer label="Message" attachments={<span />} actions={<span />} replyTo={{ author: "A", text: "B" }} />)
    const slots: Record<string, string> = {
      root: "composer",
      reply: "composer-reply",
      attachments: "composer-attachments",
      input: "composer-input",
      placeholder: "composer-input",
      toolbar: "composer-toolbar",
      actions: "composer-actions",
    }
    for (const binding of bindingsFor(composerSpec, {})) {
      const element = slot(out, slots[binding.part])
      expect(element?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="composer"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview code declares the handlers it passes", () => {
    const defaults = defaultValues(controlsFor(composerSpec))
    const code = previewCode(previewTree(composerSpec, { ...defaults, pending: true, attachment: true }))
    expect(code).toContain("const sendMessage = (text: string) =>")
    expect(code).toContain("const stopReply = () =>")
    expect(code).toContain("const removeFile = () =>")
    expect(code).toContain("onStop={stopReply}")
    expect(code).toContain("canSubmit")
  })
})
