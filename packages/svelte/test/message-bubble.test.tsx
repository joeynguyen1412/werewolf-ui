import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const reactions = [
  { emoji: "👍", count: 2, reacted: true },
  { emoji: "🎉", count: 1 },
]
const noop = () => {}

describe("MessageBubble", () => {
  for (const variant of ["default", "accent", "plain"] as const)
    test(`${variant}, full message`, async () => {
      const props = {
        variant,
        side: "end",
        author: "Linh",
        time: "10:42",
        dateTime: "2026-10-23T10:42",
        status: "read",
        edited: true,
        pinned: true,
        forwarded: true,
        replyTo: { author: "Minh", text: "Lunch?", onClick: noop },
        reactions,
        onReactionToggle: noop,
        labels: { edited: "Đã sửa" },
      } as const
      await expectParity(
        <RBubble {...props} avatar={<RAvatar alt="" size="sm">LT</RAvatar>} toolbar={<button type="button">React</button>} actions={<button type="button">Copy</button>}>
          Hello there
        </RBubble>,
        sv(
          [ui("message-bubble", "MessageBubble"), ui("avatar", "Avatar")],
          `<MessageBubble {...p}>
            {#snippet avatar()}<Avatar alt="" size="sm">LT</Avatar>{/snippet}
            {#snippet toolbar()}<button type="button">React</button>{/snippet}
            {#snippet actions()}<button type="button">Copy</button>{/snippet}
            Hello there
          </MessageBubble>`,
          "let p = $props()",
        ),
        { props },
      )
    })

  test("failed with retry, grouped, read-only reactions, quote without a click", async () => {
    const props = { status: "failed", onRetry: noop, grouped: true, author: "An", reactions, replyTo: { author: "B", text: "t" } } as const
    await expectParity(
      <RBubble {...props} avatar={<RAvatar alt="">A</RAvatar>}>
        Oops
      </RBubble>,
      sv(
        [ui("message-bubble", "MessageBubble"), ui("avatar", "Avatar")],
        `<MessageBubble {...p}>{#snippet avatar()}<Avatar alt="">A</Avatar>{/snippet}Oops</MessageBubble>`,
        "let p = $props()",
      ),
      { props },
    )
  })

  test("in selection mode the row and its checkbox toggle through the list", async () => {
    const calls: [string, boolean][] = []
    const { host, destroy } = await mountSvelte(
      sv(
        [ui("message-bubble", "MessageBubble", "messageSelectionKey"), `import { setContext } from "svelte"`],
        `<MessageBubble value="m1">{#snippet toolbar()}T{/snippet}Hi</MessageBubble>`,
        `let { calls }: { calls: [string, boolean][] } = $props()
        let picked = $state<string[]>([])
        setContext(messageSelectionKey, {
          selectionMode: true,
          isSelected: (value: string) => picked.includes(value),
          toggle: (value: string, range: boolean) => {
            calls.push([value, range])
            picked = picked.includes(value) ? picked.filter((v) => v !== value) : [...picked, value]
          },
        })`,
      ),
      { calls },
    )
    expect(host.querySelector('[data-slot="message-bubble-toolbar"]')).toBeNull()
    host.querySelector<HTMLElement>('[data-slot="message-bubble-content"]')!.click()
    flushSync()
    expect(calls).toEqual([["m1", false]])
    expect(host.querySelector('[data-slot="message-bubble"]')!.getAttribute("data-selected")).toBe("true")
    const box = host.querySelector<HTMLElement>('[data-slot="checkbox"]')!
    expect(box.getAttribute("aria-describedby")).toBe(host.querySelector('[data-slot="message-bubble-content"]')!.id)
    box.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true }))
    flushSync()
    expect(calls).toEqual([
      ["m1", false],
      ["m1", true],
    ])
    expect(box.getAttribute("data-state")).toBe("unchecked")
    destroy()
  })

  test("a touch tap shows the toolbar and a tap outside hides it", async () => {
    const { host, destroy } = await mountSvelte(sv(ui("message-bubble", "MessageBubble"), `<MessageBubble>{#snippet toolbar()}T{/snippet}Hi</MessageBubble>`))
    const root = host.querySelector('[data-slot="message-bubble"]')!
    host.querySelector('[data-slot="message-bubble-content"]')!.dispatchEvent(Object.assign(new MouseEvent("pointerup", { bubbles: true }), { pointerType: "touch" }))
    flushSync()
    expect(root.getAttribute("data-active")).toBe("true")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    flushSync()
    expect(root.getAttribute("data-active")).toBeNull()
    destroy()
  })
})
