// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/message-bubble.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { MessageBubble, MessageSelectionContext, messageBubbleReactionClassName, type MessageSelection } from "@/registry/werewolf/ui/message-bubble"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const bubbleSpec = spec as ComponentSpec
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}
const slot = (root: ParentNode, name: string) => root.querySelector(`[data-slot="${name}"]`)

describe("MessageBubble", () => {
  test("reads the author before the text, with the avatar at the outer edge", () => {
    const out = dom(
      <MessageBubble author="Linh Tran" avatar={<Avatar alt="">LT</Avatar>} time="10:41" dateTime="2026-10-23T10:41">
        Can you send the brief?
      </MessageBubble>
    )
    const root = slot(out, "message-bubble")!
    expect(root.getAttribute("data-side")).toBe("start")
    expect(root.textContent).toBe("LTLinh TranCan you send the brief?10:41")
    expect(slot(root, "message-bubble-avatar")?.querySelector('[data-slot="avatar"]')?.getAttribute("aria-hidden")).toBe("true")
    const time = root.querySelector("time")!
    expect(time.getAttribute("dateTime") ?? time.getAttribute("datetime")).toBe("2026-10-23T10:41")
  })

  test("side end reverses the row", () => {
    const out = dom(<MessageBubble side="end" variant="accent">Sure.</MessageBubble>)
    const root = slot(out, "message-bubble")!
    expect(root.getAttribute("data-side")).toBe("end")
    expect(root.className).toContain("data-[side=end]:flex-row-reverse")
    expect(slot(out, "message-bubble-footer")).toBeNull()
  })

  test("a grouped message hides the name and avatar but keeps the name for screen readers and the avatar column", () => {
    const out = dom(
      <MessageBubble grouped author="Linh Tran" avatar={<Avatar alt="">LT</Avatar>}>
        One more thing.
      </MessageBubble>
    )
    expect(slot(out, "message-bubble")?.hasAttribute("data-grouped")).toBe(true)
    expect(slot(out, "message-bubble-author")).toBeNull()
    expect(out.querySelector(".sr-only")?.textContent).toBe("Linh Tran")
    const column = slot(out, "message-bubble-avatar")!
    expect(column.children).toHaveLength(0)
    expect(column.className).toContain("w-8")
  })

  test("a status is a hidden icon with words; a failed one shows its words", () => {
    const sent = dom(<MessageBubble side="end" status="read">Hi</MessageBubble>)
    const status = slot(sent, "message-bubble-status")!
    expect(status.getAttribute("data-status")).toBe("read")
    expect(status.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(status.querySelector(".sr-only")?.textContent).toBe("Seen")
    expect(status.className).toContain("data-[status=read]:[&_svg]:text-icon-accent")

    const failed = dom(<MessageBubble side="end" status="failed" labels={{ failed: "Chưa gửi được" }}>Hi</MessageBubble>)
    const words = slot(failed, "message-bubble-status")!.querySelector("span")!
    expect(words.className).not.toContain("sr-only")
    expect(words.textContent).toBe("Chưa gửi được")
    expect(slot(failed, "message-bubble-status")!.className).toContain("data-[status=failed]:text-text-danger")
  })

  test("actions sit in the footer", () => {
    const out = dom(<MessageBubble actions={<button type="button">Retry</button>}>Hi</MessageBubble>)
    expect(slot(out, "message-bubble-actions")?.textContent).toBe("Retry")
  })

  test("every status has its icon and words: sending, sent, delivered, seen, not sent", () => {
    const words: Record<string, [string, string]> = {
      sending: ["tabler-icon-clock", "Sending"],
      sent: ["tabler-icon-check", "Sent"],
      delivered: ["tabler-icon-checks", "Delivered"],
      read: ["tabler-icon-checks", "Seen"],
      failed: ["tabler-icon-alert-circle", "Not sent"],
    }
    for (const [status, [icon, text]] of Object.entries(words)) {
      const out = slot(dom(<MessageBubble side="end" status={status as "sent"}>Hi</MessageBubble>), "message-bubble-status")!
      expect(out.querySelector("svg")?.getAttribute("class"), status).toContain(icon)
      expect(out.textContent, status).toBe(text)
    }
  })

  test("a failed message offers Retry only with onRetry", () => {
    expect(slot(dom(<MessageBubble status="failed">Hi</MessageBubble>), "message-bubble-retry")).toBeNull()
    expect(slot(dom(<MessageBubble status="sent" onRetry={() => {}}>Hi</MessageBubble>), "message-bubble-retry")).toBeNull()
    const retry = slot(dom(<MessageBubble status="failed" onRetry={() => {}} labels={{ retry: "Thử lại" }}>Hi</MessageBubble>), "message-bubble-retry")!
    expect(retry.tagName).toBe("BUTTON")
    expect(retry.getAttribute("type")).toBe("button")
    expect(retry.textContent).toBe("Thử lại")
  })

  test("edited, pinned and forwarded show as notes, the pin with its words for screen readers", () => {
    const out = dom(<MessageBubble edited pinned forwarded time="10:41">Hi</MessageBubble>)
    expect(slot(out, "message-bubble-edited")?.textContent).toBe("Edited")
    const pin = slot(out, "message-bubble-pinned")!
    expect(pin.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    expect(pin.textContent).toBe("Pinned")
    expect(slot(out, "message-bubble-forwarded")?.textContent).toBe("Forwarded")
    const body = slot(out, "message-bubble-body")!
    expect([...body.children].map((child) => child.getAttribute("data-slot"))).toEqual([
      "message-bubble-forwarded",
      "message-bubble-bubble",
      "message-bubble-footer",
    ])
  })

  test("a reply quotes the message answered, read with its words, and is a button only with onClick", () => {
    const quote = slot(dom(<MessageBubble replyTo={{ author: "Linh", text: "See you?" }}>Yes</MessageBubble>), "message-bubble-reply")!
    expect(quote.tagName).toBe("DIV")
    expect(quote.textContent).toBe("Reply to LinhSee you?")
    const button = slot(dom(<MessageBubble replyTo={{ author: "Linh", text: "See you?", onClick: () => {} }}>Yes</MessageBubble>), "message-bubble-reply")!
    expect(button.tagName).toBe("BUTTON")
    expect(button.className).toContain("focus-visible:focus-ring")
  })

  test("a reaction chip is size-inline-md tall, bound in the spec, with no numeric step", () => {
    const classes = new Set(messageBubbleReactionClassName.split(/\s+/))
    const rows = bindingsFor(bubbleSpec, {}).filter((b) => b.part === "reaction" && b.property === "height")
    expect(rows.map((b) => b.className)).toEqual(["h-inline-md"])
    expect(classes.has("h-inline-md")).toBe(true)
    expect([...classes].filter((c) => /^h-\d/.test(c))).toEqual([])
  })

  test("reactions are toggle buttons with onReactionToggle, text without it", () => {
    const reactions = [{ emoji: "👍", count: 3, reacted: true }, { emoji: "🎉", count: 1 }]
    const live = dom(<MessageBubble reactions={reactions} onReactionToggle={() => {}}>Hi</MessageBubble>)
    const chips = [...live.querySelectorAll('[data-slot="message-bubble-reaction"]')]
    expect(chips.map((chip) => chip.tagName)).toEqual(["BUTTON", "BUTTON"])
    expect(chips.map((chip) => chip.getAttribute("aria-pressed"))).toEqual(["true", "false"])
    expect(chips[0].getAttribute("aria-label")).toBe("👍 3")
    expect(chips[0].className).toContain("before:min-h-(--size-target-min)")
    const still = dom(<MessageBubble reactions={reactions}>Hi</MessageBubble>)
    const spans = [...still.querySelectorAll('[data-slot="message-bubble-reaction"]')]
    expect(spans.map((chip) => chip.tagName)).toEqual(["SPAN", "SPAN"])
    expect(spans[0].hasAttribute("data-reacted")).toBe(true)
    expect(spans[0].querySelector(".sr-only")?.textContent).toBe("👍 3")
  })

  test("the toolbar floats over the bubble and shows on hover, focus, an open menu or a tap", () => {
    const toolbar = slot(dom(<MessageBubble toolbar={<button type="button">React</button>}>Hi</MessageBubble>), "message-bubble-toolbar")!
    for (const name of [
      "opacity-0",
      "pointer-events-none",
      "group-hover/message:opacity-100",
      "group-focus-within/message:opacity-100",
      "group-data-active/message:opacity-100",
      "has-data-[state=open]:opacity-100",
    ]) {
      expect(toolbar.className, name).toContain(name)
    }
    expect(toolbar.parentElement?.getAttribute("data-slot")).toBe("message-bubble-bubble")
  })

  for (const variant of ["default", "accent", "plain"]) {
    test(`every token binding for variant ${variant} appears as a class on its part`, () => {
      const out = dom(
        <MessageSelectionContext.Provider value={{ selectionMode: true, isSelected: () => true, toggle: () => {} }}>
          <MessageBubble
            value="m1"
            variant={variant as "default"}
            author="Linh"
            time="10:41"
            status="failed"
            onRetry={() => {}}
            forwarded
            replyTo={{ author: "An", text: "Hi" }}
            reactions={[{ emoji: "👍", count: 1 }]}
            actions={<span />}
          >
            Hi
          </MessageBubble>
        </MessageSelectionContext.Provider>
      )
      const toolbar = dom(<MessageBubble toolbar={<span />}>Hi</MessageBubble>)
      for (const binding of bindingsFor(bubbleSpec, { variant }).filter((b) => b.part === "toolbar")) {
        expect(slot(toolbar, "message-bubble-toolbar")?.classList.contains(binding.className), binding.className).toBe(true)
      }
      const slots: Record<string, string> = {
        toolbar: "message-bubble",
        forwarded: "message-bubble-forwarded",
        reply: "message-bubble-reply",
        reactions: "message-bubble-reactions",
        reaction: "message-bubble-reaction",
        retry: "message-bubble-retry",
        root: "message-bubble",
        body: "message-bubble-body",
        author: "message-bubble-author",
        bubble: "message-bubble-content",
        footer: "message-bubble-footer",
        status: "message-bubble-status",
        icon: "message-bubble-status",
        actions: "message-bubble-actions",
      }
      for (const binding of bindingsFor(bubbleSpec, { variant }).filter((b) => b.part !== "toolbar")) {
        const element = slot(out, slots[binding.part])
        expect(element?.classList.contains(binding.className), `${binding.scope} ${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
      }
    })
  }

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="message-bubble"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview leaves status out until one is picked, and words it in Vietnamese", () => {
    const defaults = defaultValues(controlsFor(bubbleSpec))
    const code = previewCode(previewTree(bubbleSpec, defaults))
    expect(code).not.toContain("status=")
    expect(code).toContain("toolbar={")
    expect(code).toContain("const sampleReactions = [")
    expect(code).toContain("const addReaction = (emoji: string) =>")
    const vi = previewCode(previewTree(bubbleSpec, { ...defaults, status: "failed" }, "vi"), "vi")
    expect(vi).toContain('status="failed"')
    expect(vi).toContain('read: "Đã xem"')
    expect(vi).toContain("onRetry={retrySend}")
  })
})

describe("MessageBubble selection and touch", () => {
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

  const selection = (picked: string[], calls: [string, boolean][]): MessageSelection => ({
    selectionMode: true,
    isSelected: (value) => picked.includes(value),
    toggle: (value, range) => calls.push([value, range]),
  })

  test("in selection mode a checkbox, described by the text, replaces the toolbar; a press on the row toggles", async () => {
    const calls: [string, boolean][] = []
    await act(async () =>
      root.render(
        <MessageSelectionContext.Provider value={selection(["m1"], calls)}>
          <MessageBubble value="m1" toolbar={<button type="button">React</button>}>
            Hi
          </MessageBubble>
        </MessageSelectionContext.Provider>
      )
    )
    const row = slot(container, "message-bubble")!
    expect(row.hasAttribute("data-selectable")).toBe(true)
    expect(row.hasAttribute("data-selected")).toBe(true)
    expect(slot(container, "message-bubble-toolbar")).toBeNull()
    const box = container.querySelector<HTMLButtonElement>('[role="checkbox"]')!
    expect(box.getAttribute("aria-label")).toBe("Select message")
    expect(document.getElementById(box.getAttribute("aria-describedby")!)?.textContent).toBe("Hi")
    await act(async () => box.click())
    await act(async () => slot(container, "message-bubble-content")!.dispatchEvent(new MouseEvent("click", { bubbles: true, shiftKey: true })))
    expect(calls).toEqual([
      ["m1", false],
      ["m1", true],
    ])
  })

  test("a message without a value never joins the selection", async () => {
    await act(async () =>
      root.render(
        <MessageSelectionContext.Provider value={selection([], [])}>
          <MessageBubble>Hi</MessageBubble>
        </MessageSelectionContext.Provider>
      )
    )
    expect(container.querySelector('[role="checkbox"]')).toBeNull()
  })

  // jsdom has no PointerEvent: a mouse event with the pointer type React reads.
  const pointer = (type: string, pointerType = "mouse") => {
    const event = new MouseEvent(type, { bubbles: true })
    Object.defineProperty(event, "pointerType", { value: pointerType })
    return event
  }

  test("a tap on a touch screen shows the toolbar, and a tap outside hides it", async () => {
    await act(async () => root.render(<MessageBubble toolbar={<button type="button">React</button>}>Hi</MessageBubble>))
    const row = slot(container, "message-bubble")!
    const content = slot(container, "message-bubble-content")!
    await act(async () => content.dispatchEvent(pointer("pointerup", "touch")))
    expect(row.hasAttribute("data-active")).toBe(true)
    await act(async () => document.body.dispatchEvent(pointer("pointerdown")))
    expect(row.hasAttribute("data-active")).toBe(false)
    await act(async () => content.dispatchEvent(pointer("pointerup")))
    expect(row.hasAttribute("data-active")).toBe(false)
  })
})
