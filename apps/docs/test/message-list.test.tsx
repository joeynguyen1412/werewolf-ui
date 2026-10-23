// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import spec from "../../../components/message-list.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { MessageBubble } from "@/registry/werewolf/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/ui/message-list"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const listSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)

// jsdom has no layout: give the viewport a fixed size and record where it is asked to scroll.
function fakeLayout(viewport: HTMLElement, { scrollHeight = 1000, clientHeight = 200, scrollTop = 800 } = {}) {
  Object.defineProperty(viewport, "scrollHeight", { configurable: true, get: () => scrollHeight })
  Object.defineProperty(viewport, "clientHeight", { configurable: true, get: () => clientHeight })
  Object.defineProperty(viewport, "scrollTop", { configurable: true, writable: true, value: scrollTop })
}

const messages = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <MessageBubble key={index} author="Linh">
      {`Message ${index + 1}`}
    </MessageBubble>
  ))

describe("MessageList", () => {
  let container: HTMLDivElement
  let root: Root
  let scrollTo: ReturnType<typeof vi.fn>
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
    scrollTo = vi.fn()
    ;(HTMLElement.prototype as { scrollTo?: unknown }).scrollTo = scrollTo
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo
  })

  test("is a focusable log named by its label", () => {
    const out = dom(<MessageList label="Messages with Linh">{messages(2)}</MessageList>)
    const log = out.querySelector('[role="log"]')!
    expect(log.getAttribute("aria-label")).toBe("Messages with Linh")
    expect(log.getAttribute("tabindex")).toBe("0")
    expect(log.className).toContain("focus-visible:focus-ring")
    expect(log.querySelectorAll('[data-slot="message-bubble"]')).toHaveLength(2)
  })

  test("typing draws dots in the log and says its words once, outside it", () => {
    const idle = dom(<MessageList label="Chat">{messages(1)}</MessageList>)
    expect(slot(idle, "message-list-typing")).toBeNull()
    expect(slot(idle, "message-list-status")?.getAttribute("role")).toBe("status")
    expect(slot(idle, "message-list-status")?.textContent).toBe("")

    const out = dom(<MessageList typing typingLabel="Linh is typing" label="Chat">{messages(1)}</MessageList>)
    const typing = slot(out, "message-list-typing")!
    expect(typing.getAttribute("aria-hidden")).toBe("true")
    expect(typing.querySelectorAll('[data-slot="message-list-dot"]')).toHaveLength(3)
    const status = slot(out, "message-list-status")!
    expect(status.textContent).toBe("Linh is typing")
    expect(status.closest('[role="log"]')).toBeNull()
  })

  test("typingUsers names who is typing, in the status region and beside the dots, with the first avatar", () => {
    const words = (users: { name: string }[]) => {
      const out = dom(<MessageList typingUsers={users} label="Chat">{messages(1)}</MessageList>)
      return [slot(out, "message-list-status")?.textContent, slot(out, "message-list-typing-text")?.textContent]
    }
    expect(words([{ name: "Linh" }])).toEqual(["Linh is typing", "Linh is typing"])
    expect(words([{ name: "Linh" }, { name: "An" }])).toEqual(["Linh and An are typing", "Linh and An are typing"])
    expect(words([{ name: "Linh" }, { name: "An" }, { name: "Minh" }])[0]).toBe("Linh, An and Minh are typing")
    expect(words([{ name: "Linh" }, { name: "An" }, { name: "Minh" }, { name: "Bao" }])[0]).toBe("Linh, An and 2 others are typing")
    expect(words([])).toEqual(["", undefined])

    const out = dom(<MessageList typingUsers={[{ name: "Linh" }, { name: "An", avatar: <span data-testid="an" /> }]} label="Chat">{messages(1)}</MessageList>)
    expect(out.querySelector('[data-slot="message-list-typing"] [data-testid="an"]')).not.toBeNull()
    expect(slot(out, "message-list-typing-text")?.closest('[aria-hidden="true"]')).not.toBeNull()
  })

  test("two or more typing people overlap in an AvatarStack, three at most and +N", () => {
    const user = (name: string) => ({ name, avatar: <Avatar alt="" size="sm">{name[0]}</Avatar> })
    const one = dom(<MessageList typingUsers={[user("Linh")]} label="Chat">{messages(1)}</MessageList>)
    expect(one.querySelector('[data-slot="avatar-stack"]')).toBeNull()
    expect(slot(one, "message-list-typing-avatar")?.querySelectorAll('[data-slot="avatar"]')).toHaveLength(1)
    const four = dom(<MessageList typingUsers={["Linh", "An", "Minh", "Bao"].map(user)} label="Chat">{messages(1)}</MessageList>)
    const stack = slot(four, "message-list-typing-avatar")!.querySelector('[data-slot="avatar-stack"]')!
    expect(stack.getAttribute("data-size")).toBe("sm")
    expect(stack.querySelectorAll('[data-slot="avatar"]')).toHaveLength(3)
    expect(stack.querySelector('[data-slot="avatar-stack-more"]')?.textContent).toBe("+1")
    expect(slot(four, "message-list-typing-text")?.className).toContain("text-text-secondary")
  })

  test("typing words translate through labels, and typingLabel wins over them", () => {
    const vi = dom(<MessageList typingUsers={[{ name: "Linh" }]} labels={{ typing: (names) => `${names.join(", ")} đang soạn tin` }} label="Chat">{messages(1)}</MessageList>)
    expect(slot(vi, "message-list-status")?.textContent).toBe("Linh đang soạn tin")
    const fixed = dom(<MessageList typingUsers={[{ name: "Linh" }]} typingLabel="Someone is typing" label="Chat">{messages(1)}</MessageList>)
    expect(slot(fixed, "message-list-status")?.textContent).toBe("Someone is typing")
    const anonymous = dom(<MessageList typing label="Chat">{messages(1)}</MessageList>)
    expect(slot(anonymous, "message-list-status")?.textContent).toBe("Typing")
    expect(slot(anonymous, "message-list-typing-text")).toBeNull()
  })

  test("typingVariant plain draws the dots without a bubble", () => {
    const bubble = slot(dom(<MessageList typing typingVariant="plain" label="Chat">{messages(1)}</MessageList>), "message-list-typing-bubble")!
    expect(bubble.getAttribute("data-variant")).toBe("plain")
    expect(bubble.className).toContain("data-[variant=plain]:bg-transparent")
    expect(bubble.className).toContain("data-[variant=plain]:border-transparent")
  })

  test("the dots pulse one after the other on the loop token, and hold still under reduced motion", () => {
    const out = dom(<MessageList typing label="Chat">{messages(1)}</MessageList>)
    const dots = [...out.querySelectorAll<HTMLElement>('[data-slot="message-list-dot"]')]
    for (const dot of dots) expect(dot.className).toContain("motion-safe:animate-pulse")
    expect(dots[1].className).toContain("[animation-delay:calc(var(--duration-loop)*0.15)]")
    expect(dots[2].className).toContain("[animation-delay:calc(var(--duration-loop)*0.3)]")
  })

  test("opens at the newest message and follows new ones while the reader is at the end", async () => {
    await act(async () => root.render(<MessageList label="Chat">{messages(3)}</MessageList>))
    const viewport = slot(container, "message-list-viewport")!
    expect(scrollTo).toHaveBeenCalled()
    fakeLayout(viewport)
    scrollTo.mockClear()
    await act(async () => root.render(<MessageList label="Chat">{messages(4)}</MessageList>))
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "instant" })
  })

  test("stays put once the reader scrolls up, and offers the jump button", async () => {
    await act(async () => root.render(<MessageList label="Chat">{messages(3)}</MessageList>))
    const viewport = slot(container, "message-list-viewport")!
    const jump = slot(container, "message-list-jump")!
    expect(jump.hasAttribute("data-hidden")).toBe(true)
    expect(jump.getAttribute("aria-hidden")).toBe("true")
    expect(jump.querySelector("button")?.getAttribute("tabindex")).toBe("-1")

    fakeLayout(viewport, { scrollTop: 100 })
    await act(async () => viewport.dispatchEvent(new Event("scroll", { bubbles: true })))
    expect(jump.hasAttribute("data-hidden")).toBe(false)
    expect(jump.hasAttribute("aria-hidden")).toBe(false)
    expect(jump.querySelector("button")?.hasAttribute("tabindex")).toBe(false)

    scrollTo.mockClear()
    await act(async () => root.render(<MessageList label="Chat">{messages(4)}</MessageList>))
    expect(scrollTo).not.toHaveBeenCalled()

    const button = jump.querySelector("button")!
    expect(button.getAttribute("aria-label")).toBe("Jump to latest")
    await act(async () => button.click())
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 1000, behavior: "auto" })
    expect(document.activeElement).toBe(viewport)
    expect(jump.hasAttribute("data-hidden")).toBe(true)
  })

  test("the jump scrolls smoothly only with motion allowed, and takes a translated name", async () => {
    await act(async () => root.render(<MessageList label="Chat" labels={{ jumpToLatest: "Tới tin mới nhất" }}>{messages(3)}</MessageList>))
    const viewport = slot(container, "message-list-viewport")!
    expect(viewport.className).toContain("motion-safe:scroll-smooth")
    expect(slot(container, "message-list-jump")!.querySelector("button")?.getAttribute("aria-label")).toBe("Tới tin mới nhất")
  })

  test("stickToBottom false opens at the end but never follows", async () => {
    await act(async () => root.render(<MessageList stickToBottom={false} label="Chat">{messages(3)}</MessageList>))
    expect(scrollTo).toHaveBeenCalledTimes(1)
    await act(async () => root.render(<MessageList stickToBottom={false} label="Chat">{messages(4)}</MessageList>))
    expect(scrollTo).toHaveBeenCalledTimes(1)
  })

  const picked = (count: number) =>
    Array.from({ length: count }, (_, index) => (
      <MessageBubble key={index} value={`m${index + 1}`} author="Linh">
        {`Message ${index + 1}`}
      </MessageBubble>
    ))

  test("selection mode gives each message a checkbox; presses pick, Shift picks a range, in message order", async () => {
    const changes: string[][] = []
    await act(async () => root.render(<MessageList selectionMode label="Chat" onSelectedChange={(v) => changes.push(v)}>{picked(5)}</MessageList>))
    const boxes = () => [...container.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')]
    expect(boxes()).toHaveLength(5)
    await act(async () => boxes()[3].click())
    await act(async () => slot(container, "message-list-content")!.querySelectorAll<HTMLElement>('[data-slot="message-bubble-content"]')[1].dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })))
    expect(changes).toEqual([["m4"], ["m2", "m3", "m4"]])
    expect(boxes().map((box) => box.getAttribute("aria-checked"))).toEqual(["false", "true", "true", "true", "false"])
    expect(slot(container, "message-list-selection-status")?.textContent).toBe("3 selected")
    await act(async () => boxes()[2].click())
    expect(changes.at(-1)).toEqual(["m2", "m4"])
  })

  test("controlled selection follows selected only, and Escape asks to leave selection mode", async () => {
    const modes: boolean[] = []
    const changes: string[][] = []
    await act(async () =>
      root.render(
        <MessageList selectionMode selected={["m1"]} onSelectedChange={(v) => changes.push(v)} onSelectionModeChange={(m) => modes.push(m)} label="Chat" labels={{ selected: (n) => `Đã chọn ${n}` }}>
          {picked(3)}
        </MessageList>
      )
    )
    const boxes = [...container.querySelectorAll<HTMLButtonElement>('[role="checkbox"]')]
    await act(async () => boxes[1].click())
    expect(changes).toEqual([["m1", "m2"]])
    expect(boxes[1].getAttribute("aria-checked")).toBe("false")
    expect(slot(container, "message-list-selection-status")?.textContent).toBe("Đã chọn 1")
    await act(async () => boxes[1].dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
    expect(modes).toEqual([false])
  })

  test("without selection mode there are no checkboxes and no selection words", () => {
    const out = dom(<MessageList label="Chat">{picked(2)}</MessageList>)
    expect(out.querySelector('[role="checkbox"]')).toBeNull()
    expect(slot(out, "message-list-selection-status")?.textContent).toBe("")
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(<MessageList typingUsers={[{ name: "Linh" }]} label="Chat">{messages(1)}</MessageList>)
    const slots: Record<string, string> = {
      root: "message-list",
      viewport: "message-list-viewport",
      content: "message-list-content",
      typing: "message-list-typing",
      typingBubble: "message-list-typing-bubble",
      typingText: "message-list-typing-text",
      dot: "message-list-dot",
      jump: "message-list-jump",
    }
    for (const binding of bindingsFor(listSpec, {})) {
      const element = slot(out, slots[binding.part])
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="message-list"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview prints the typing words only while typing is on", () => {
    const defaults = defaultValues(controlsFor(listSpec))
    const idle = previewCode(previewTree(listSpec, defaults))
    expect(idle).toContain('label="Messages with Linh"')
    expect(idle).not.toContain("typingLabel")
    const typing = previewCode(previewTree(listSpec, { ...defaults, typing: true }))
    expect(typing).toContain('typingLabel="Linh is typing"')
    expect(typing).toContain("typingAvatar={")
  })
})
