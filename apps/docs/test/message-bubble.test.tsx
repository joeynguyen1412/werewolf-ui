// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, test } from "vitest"

import spec from "../../../components/message-bubble.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Avatar } from "@/registry/werewolf/ui/avatar"
import { MessageBubble } from "@/registry/werewolf/ui/message-bubble"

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
    expect(status.querySelector(".sr-only")?.textContent).toBe("Read")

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

  for (const variant of ["default", "accent", "plain"]) {
    test(`every token binding for variant ${variant} appears as a class on its part`, () => {
      const out = dom(
        <MessageBubble variant={variant as "default"} author="Linh" time="10:41" status="sent" actions={<span />}>
          Hi
        </MessageBubble>
      )
      const slots: Record<string, string> = {
        root: "message-bubble",
        body: "message-bubble-body",
        author: "message-bubble-author",
        bubble: "message-bubble-content",
        footer: "message-bubble-footer",
        status: "message-bubble-status",
        icon: "message-bubble-status",
        actions: "message-bubble-actions",
      }
      for (const binding of bindingsFor(bubbleSpec, { variant })) {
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
    expect(previewCode(previewTree(bubbleSpec, defaults))).not.toContain("status=")
    const vi = previewCode(previewTree(bubbleSpec, { ...defaults, status: "read" }, "vi"), "vi")
    expect(vi).toContain('status="read"')
    expect(vi).toContain('read: "Đã xem"')
  })
})
