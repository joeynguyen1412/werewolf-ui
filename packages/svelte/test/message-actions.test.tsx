import { describe, expect, test, vi } from "vitest"
import { flushSync, tick } from "svelte"

import { MessageActions as RActions } from "@/registry/werewolf/ui/message-actions"
import { expectParity, mountSvelte, sv, ui } from "./helpers/parity"

const noop = () => {}
const actions = sv(ui("message-actions", "MessageActions"), "<MessageActions {...p} />", "let p = $props()")

describe("MessageActions", () => {
  test("every built-in action and a control of your own", async () => {
    await expectParity(
      <RActions onReact={noop} onReply={noop} onForward={noop} pinned onPinnedChange={noop} onSelect={noop} labels={{ reply: "Trả lời" }}>
        <button type="button">More</button>
      </RActions>,
      sv(ui("message-actions", "MessageActions"), `<MessageActions {...p}><button type="button">More</button></MessageActions>`, "let p = $props()"),
      {
        props: { onReact: noop, onReply: noop, onForward: noop, pinned: true, onPinnedChange: noop, onSelect: noop, labels: { reply: "Trả lời" } },
        ignore: /^(?:aria-controls|aria-expanded|aria-haspopup|data-state|tabindex|aria-describedby)$/,
      },
    )
  })

  test("only reply", async () => {
    await expectParity(<RActions onReply={noop} />, actions, { props: { onReply: noop }, ignore: /^(?:tabindex|data-state|aria-describedby)$/ })
  })

  test("one tab stop, arrow keys, pin and a quick reaction", async () => {
    const onPinnedChange = vi.fn()
    const onReact = vi.fn()
    const { host, destroy } = await mountSvelte(actions, { onReact, onReply: noop, onPinnedChange }, document.body.appendChild(document.createElement("div")))
    await tick()
    const buttons = () => [...host.querySelectorAll<HTMLButtonElement>('[data-slot="message-actions"] > button, [data-slot="message-actions"] button')].filter((b, i, all) => all.indexOf(b) === i)
    expect(buttons().map((b) => b.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"])
    buttons()[0].focus()
    buttons()[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }))
    flushSync()
    expect(document.activeElement).toBe(buttons()[2])
    expect(buttons()[2].getAttribute("tabindex")).toBe("0")
    buttons()[2].click()
    expect(onPinnedChange).toHaveBeenCalledWith(true)
    buttons()[0].click()
    for (let i = 0; i < 50 && !document.querySelector('[data-slot="message-actions-reaction"]'); i++) await new Promise((r) => setTimeout(r, 10))
    document.querySelector<HTMLButtonElement>('[data-slot="message-actions-reaction"]')!.click()
    expect(onReact).toHaveBeenCalledWith("👍")
    destroy()
  })
})
