import { describe, expect, test } from "vitest"
import { h, ref } from "vue"
import { mount } from "@vue/test-utils"

import { MessageList as RList } from "@/registry/werewolf/ui/message-list"
import { MessageBubble as RBubble } from "@/registry/werewolf/ui/message-bubble"
import { Avatar as RAvatar } from "@/registry/werewolf/ui/avatar"
import { MessageList as VList } from "@/registry/werewolf/vue/ui/message-list"
import { MessageBubble as VBubble } from "@/registry/werewolf/vue/ui/message-bubble"
import { Avatar as VAvatar } from "@/registry/werewolf/vue/ui/avatar"
import { expectParity } from "./helpers/parity"

describe("MessageList", () => {
  test("messages and a typing indicator with one avatar", async () => {
    await expectParity(
      <RList label="Messages with Linh" typingUsers={[{ name: "Linh", avatar: <RAvatar alt="">LT</RAvatar> }]} labels={{ jumpToLatest: "Mới nhất" }}>
        <RBubble value="a">Hi</RBubble>
        <RBubble value="b" side="end">Hello</RBubble>
      </RList>,
      VList,
      { label: "Messages with Linh", typingUsers: [{ name: "Linh" }], labels: { jumpToLatest: "Mới nhất" } },
      {
        default: () => [h(VBubble, { value: "a" }, () => "Hi"), h(VBubble, { value: "b", side: "end" }, () => "Hello")],
        "typing-user-avatar": () => [h(VAvatar, { alt: "" }, () => "LT")],
      },
    )
  })

  test("several typing users overlap in an AvatarStack, plain variant", async () => {
    const users = ["Linh", "An", "Minh", "Hoa"]
    await expectParity(
      <RList label="Group" typingVariant="plain" typingUsers={users.map((name) => ({ name, avatar: <RAvatar alt="">{name[0]}</RAvatar> }))}>
        <RBubble>Hi</RBubble>
      </RList>,
      VList,
      { label: "Group", typingVariant: "plain", typingUsers: users.map((name) => ({ name })) },
      {
        default: () => [h(VBubble, null, () => "Hi")],
        "typing-user-avatar": ({ user }: { user: { name: string } }) => [h(VAvatar, { alt: "" }, () => user.name[0])],
      },
    )
  })

  test("typing without names, a typing avatar, selection mode", async () => {
    await expectParity(
      <RList label="Chat" typing typingAvatar={<RAvatar alt="">AI</RAvatar>} selectionMode defaultSelected={["a"]}>
        <RBubble value="a">One</RBubble>
        <RBubble value="b">Two</RBubble>
      </RList>,
      VList,
      { label: "Chat", typing: true, selectionMode: true, defaultSelected: ["a"] },
      {
        default: () => [h(VBubble, { value: "a" }, () => "One"), h(VBubble, { value: "b" }, () => "Two")],
        "typing-avatar": () => h(VAvatar, { alt: "" }, () => "AI"),
      },
    )
  })

  test("Shift picks a range, Escape leaves selection mode", async () => {
    const selected = ref<string[]>([])
    const mode = ref(true)
    const wrapper = mount(
      () =>
        h(
          VList,
          {
            label: "Chat",
            selectionMode: mode.value,
            "onUpdate:selectionMode": (value: boolean) => (mode.value = value),
            selected: selected.value,
            "onUpdate:selected": (value: string[] | undefined) => (selected.value = value ?? []),
          },
          () => ["a", "b", "c", "d"].map((value) => h(VBubble, { value, key: value }, () => value.toUpperCase())),
        ),
      { attachTo: document.body },
    )
    const bubbles = () => wrapper.findAll('[data-slot="message-bubble-content"]')
    await bubbles()[0].trigger("click")
    expect(selected.value).toEqual(["a"])
    await bubbles()[2].trigger("click", { shiftKey: true })
    expect(selected.value).toEqual(["a", "b", "c"])
    expect(wrapper.find('[data-slot="message-list-selection-status"]').text()).toBe("3 selected")
    await wrapper.find('[data-slot="message-list-viewport"]').trigger("keydown", { key: "Escape" })
    expect(mode.value).toBe(false)
    expect(wrapper.find('[data-slot="message-bubble-select"]').exists()).toBe(false)
    wrapper.unmount()
  })

  test("uncontrolled selection keeps its own state", async () => {
    const wrapper = mount(VList, {
      props: { label: "Chat", selectionMode: true, defaultSelected: ["b"] },
      slots: { default: () => ["a", "b"].map((value) => h(VBubble, { value, key: value }, () => value)) },
      attachTo: document.body,
    })
    await wrapper.findAll('[data-slot="message-bubble-content"]')[0].trigger("click")
    expect(wrapper.emitted("update:selected")?.at(-1)).toEqual([["a", "b"]])
    expect(wrapper.findAll('[data-selected="true"]').length).toBe(2)
    wrapper.unmount()
  })
})
