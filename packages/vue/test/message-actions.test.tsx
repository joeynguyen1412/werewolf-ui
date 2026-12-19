import { describe, expect, test, vi } from "vitest"
import { h, nextTick } from "vue"
import { mount } from "@vue/test-utils"

import { MessageActions as RActions } from "@/registry/werewolf/ui/message-actions"
import { MessageActions as VActions } from "@/registry/werewolf/vue/ui/message-actions"
import { expectParity } from "./helpers/parity"

const noop = () => {}

describe("MessageActions", () => {
  test("every built-in action and a control of your own", async () => {
    await expectParity(
      <RActions onReact={noop} onReply={noop} onForward={noop} pinned onPinnedChange={noop} onSelect={noop} labels={{ reply: "Trả lời" }}>
        <button type="button">More</button>
      </RActions>,
      VActions,
      { onReact: noop, onReply: noop, onForward: noop, pinned: true, onPinnedChange: noop, onSelect: noop, labels: { reply: "Trả lời" } },
      { default: () => h("button", { type: "button" }, "More") },
      { ignore: /^(?:aria-controls|aria-expanded|aria-haspopup|data-state|tabindex)$/ },
    )
  })

  test("only reply", async () => {
    await expectParity(<RActions onReply={noop} />, VActions, { onReply: noop }, {}, { ignore: /^tabindex$/ })
  })

  test("one tab stop, arrow keys, pin and a quick reaction", async () => {
    const onPinnedChange = vi.fn()
    const onReact = vi.fn()
    const wrapper = mount(VActions, { props: { onReact, onReply: noop, onPinnedChange }, attachTo: document.body })
    await nextTick()
    const buttons = () => wrapper.findAll("button")
    expect(buttons().map((b) => b.attributes("tabindex"))).toEqual(["0", "-1", "-1"])
    ;(buttons()[0].element as HTMLButtonElement).focus()
    await buttons()[0].trigger("keydown", { key: "ArrowLeft" })
    expect(document.activeElement).toBe(buttons()[2].element)
    expect(buttons()[2].attributes("tabindex")).toBe("0")
    await buttons()[2].trigger("click")
    expect(onPinnedChange).toHaveBeenCalledWith(true)
    await buttons()[0].trigger("click")
    for (let i = 0; i < 20 && !document.querySelector('[data-slot="message-actions-reaction"]'); i++) await new Promise((r) => setTimeout(r, 10))
    ;(document.querySelector('[data-slot="message-actions-reaction"]') as HTMLButtonElement).click()
    expect(onReact).toHaveBeenCalledWith("👍")
    wrapper.unmount()
  })
})
