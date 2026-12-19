import { describe, expect, test } from "vitest"
import { computed, defineComponent, h, provide, ref } from "vue"
import { mount } from "@vue/test-utils"

import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { MessageBubble as VBubble, messageSelectionKey } from "@/registry/werewolf/vue/ui/message-bubble"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { expectParity } from "./helpers/parity"

const reactions = [
  { emoji: "👍", count: 2, reacted: true },
  { emoji: "🎉", count: 1 },
]

describe("MessageBubble", () => {
  for (const variant of ["default", "accent", "plain"] as const)
    test(`${variant}, full message`, async () => {
      await expectParity(
        <RBubble
          variant={variant}
          side="end"
          author="Linh"
          avatar={<RAvatar alt="" size="sm">LT</RAvatar>}
          time="10:42"
          dateTime="2026-10-23T10:42"
          status="read"
          edited
          pinned
          forwarded
          replyTo={{ author: "Minh", text: "Lunch?", onClick: () => {} }}
          reactions={reactions}
          onReactionToggle={() => {}}
          toolbar={<button type="button">React</button>}
          actions={<button type="button">Copy</button>}
          labels={{ edited: "Đã sửa" }}
        >
          Hello there
        </RBubble>,
        VBubble,
        {
          variant,
          side: "end",
          author: "Linh",
          time: "10:42",
          dateTime: "2026-10-23T10:42",
          status: "read",
          edited: true,
          pinned: true,
          forwarded: true,
          replyTo: { author: "Minh", text: "Lunch?", onClick: () => {} },
          reactions,
          onReactionToggle: () => {},
          labels: { edited: "Đã sửa" },
        },
        {
          default: () => "Hello there",
          avatar: () => h(VAvatar, { alt: "", size: "sm" }, () => "LT"),
          toolbar: () => h("button", { type: "button" }, "React"),
          actions: () => h("button", { type: "button" }, "Copy"),
        },
      )
    })

  test("failed with retry, grouped, read-only reactions, quote without a click", async () => {
    await expectParity(
      <RBubble status="failed" onRetry={() => {}} grouped author="An" avatar={<RAvatar alt="">A</RAvatar>} reactions={reactions} replyTo={{ author: "B", text: "t" }}>
        Oops
      </RBubble>,
      VBubble,
      { status: "failed", onRetry: () => {}, grouped: true, author: "An", reactions, replyTo: { author: "B", text: "t" } },
      { default: () => "Oops", avatar: () => h(VAvatar, { alt: "" }, () => "A") },
    )
  })

  test("in selection mode the row and its checkbox toggle through the list", async () => {
    const picked = ref<string[]>([])
    const calls: [string, boolean][] = []
    const List = defineComponent({
      setup(_, { slots }) {
        provide(
          messageSelectionKey,
          computed(() => ({
            selectionMode: true,
            isSelected: (value: string) => picked.value.includes(value),
            toggle: (value: string, range: boolean) => {
              calls.push([value, range])
              picked.value = picked.value.includes(value) ? picked.value.filter((v) => v !== value) : [...picked.value, value]
            },
          })),
        )
        return () => slots.default?.()
      },
    })
    const wrapper = mount(List, { slots: { default: () => h(VBubble, { value: "m1" }, { default: () => "Hi", toolbar: () => "T" }) }, attachTo: document.body })
    expect(wrapper.find('[data-slot="message-bubble-toolbar"]').exists()).toBe(false)
    await wrapper.find('[data-slot="message-bubble-content"]').trigger("click")
    expect(calls).toEqual([["m1", false]])
    expect(wrapper.find('[data-slot="message-bubble"]').attributes("data-selected")).toBe("true")
    await wrapper.find('[data-slot="checkbox"]').trigger("click", { shiftKey: true })
    expect(calls).toEqual([
      ["m1", false],
      ["m1", true],
    ])
    expect(wrapper.find('[data-slot="checkbox"]').attributes("data-state")).toBe("unchecked")
    wrapper.unmount()
  })

  test("a touch tap shows the toolbar and a tap outside hides it", async () => {
    const wrapper = mount(VBubble, { slots: { default: () => "Hi", toolbar: () => "T" }, attachTo: document.body })
    await wrapper.find('[data-slot="message-bubble-content"]').trigger("pointerup", { pointerType: "touch" })
    expect(wrapper.attributes("data-active")).toBe("true")
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes("data-active")).toBeUndefined()
    wrapper.unmount()
  })
})
