import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import { MessageList as RList } from "@/registry/werewolf/ui/message-list"
import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const imports = [ui("message-list", "MessageList"), ui("message-bubble", "MessageBubble"), ui("avatar", "Avatar")]

describe("MessageList", () => {
  test("messages and a typing indicator with one avatar", async () => {
    await expectParity(
      <RList label="Messages with Linh" typingUsers={[{ name: "Linh", avatar: <RAvatar alt="">LT</RAvatar> }]} labels={{ jumpToLatest: "Mới nhất" }}>
        <RBubble value="a">Hi</RBubble>
        <RBubble value="b" side="end">Hello</RBubble>
      </RList>,
      sv(
        imports,
        `<MessageList label="Messages with Linh" typingUsers={[{ name: "Linh", avatar: { alt: "", children: lt } }]} labels={{ jumpToLatest: "Mới nhất" }}>
          <MessageBubble value="a">Hi</MessageBubble>
          <MessageBubble value="b" side="end">Hello</MessageBubble>
        </MessageList>
        {#snippet lt()}LT{/snippet}`,
      ),
    )
  })

  test("several typing users overlap in an AvatarStack, plain variant", async () => {
    const users = ["Linh", "An", "Minh", "Hoa"]
    await expectParity(
      <RList label="Group" typingVariant="plain" typingUsers={users.map((name) => ({ name, avatar: <RAvatar alt="" name={name} /> }))}>
        <RBubble>Hi</RBubble>
      </RList>,
      sv(
        imports,
        `<MessageList label="Group" typingVariant="plain" typingUsers={users.map((name) => ({ name, avatar: { alt: "", name } }))}>
          <MessageBubble>Hi</MessageBubble>
        </MessageList>`,
        `const users = ${JSON.stringify(users)}`,
      ),
    )
  })

  test("typing without names, a typing avatar, selection mode", async () => {
    await expectParity(
      <RList label="Chat" typing typingAvatar={<RAvatar alt="">AI</RAvatar>} selectionMode defaultSelected={["a"]}>
        <RBubble value="a">One</RBubble>
        <RBubble value="b">Two</RBubble>
      </RList>,
      sv(
        imports,
        `<MessageList label="Chat" typing selectionMode defaultSelected={["a"]}>
          {#snippet typingAvatar()}<Avatar alt="">AI</Avatar>{/snippet}
          <MessageBubble value="a">One</MessageBubble>
          <MessageBubble value="b">Two</MessageBubble>
        </MessageList>`,
      ),
    )
  })

  test("Shift picks a range, Escape leaves selection mode", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<MessageList label="Chat" bind:selectionMode={mode} bind:selected>
          {#each ["a", "b", "c", "d"] as value (value)}<MessageBubble {value}>{value.toUpperCase()}</MessageBubble>{/each}
        </MessageList>
        <output>{mode}|{selected.join(",")}</output>`,
        `let mode = $state(true)\nlet selected = $state<string[]>([])`,
      ),
    )
    const bubbles = () => host.querySelectorAll<HTMLElement>('[data-slot="message-bubble-content"]')
    const out = () => host.querySelector("output")!.textContent
    bubbles()[0].click()
    flushSync()
    expect(out()).toBe("true|a")
    bubbles()[2].dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: true }))
    flushSync()
    expect(out()).toBe("true|a,b,c")
    expect(host.querySelector('[data-slot="message-list-selection-status"]')!.textContent).toBe("3 selected")
    host.querySelector('[data-slot="message-list-viewport"]')!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }))
    flushSync()
    expect(out()).toBe("false|a,b,c")
    expect(host.querySelector('[data-slot="message-bubble-select"]')).toBeNull()
    destroy()
  })

  test("uncontrolled selection keeps its own state", async () => {
    const changes: string[][] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<MessageList label="Chat" selectionMode defaultSelected={["b"]} {onSelectedChange}>
          {#each ["a", "b"] as value (value)}<MessageBubble {value}>{value}</MessageBubble>{/each}
        </MessageList>`,
        "let { onSelectedChange } = $props()",
      ),
      { onSelectedChange: (v: string[]) => changes.push(v) },
    )
    host.querySelectorAll<HTMLElement>('[data-slot="message-bubble-content"]')[0].click()
    flushSync()
    expect(changes.at(-1)).toEqual(["a", "b"])
    expect(host.querySelectorAll('[data-selected="true"]').length).toBe(2)
    destroy()
  })

  test("a message added after the first render arrives, the first ones do not", async () => {
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<MessageList label="Chat">{#each items as value (value)}<MessageBubble {value}>{value}</MessageBubble>{/each}</MessageList><button onclick={() => (items = [...items, "c"])}>add</button>`,
        `let items = $state(["a", "b"])`,
      ),
    )
    await Promise.resolve()
    const rows = () => [...host.querySelectorAll<HTMLElement>('[data-slot="message-bubble"]')]
    expect(rows().map((row) => row.getAttribute("data-initial"))).toEqual(["true", "true"])
    host.querySelector<HTMLButtonElement>("button:not([data-slot])")!.click()
    flushSync()
    await Promise.resolve()
    expect(rows().map((row) => row.getAttribute("data-initial"))).toEqual(["true", "true", null])
    destroy()
  })
})
