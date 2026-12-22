import { afterEach, describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { mount, type VueWrapper } from "@vue/test-utils"

import { Checkbox } from "@/registry/werewolf/vue/ui/checkbox"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/werewolf/vue/ui/collapsible"
import { MessageBubble } from "@/registry/werewolf/vue/ui/message-bubble"
import { MessageList } from "@/registry/werewolf/vue/ui/message-list"
import { RadioGroup, RadioGroupItem } from "@/registry/werewolf/vue/ui/radio-group"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/werewolf/vue/ui/tabs"
import { ToolCall } from "@/registry/werewolf/vue/ui/tool-call"
import { Tree, TreeItem } from "@/registry/werewolf/vue/ui/tree"

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

const show = (render: () => unknown) => (wrapper = mount({ render } as never, { attachTo: document.body }))
const slots = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`)]
const initial = (name: string) => slots(name).map((element) => element.hasAttribute("data-initial"))
const settle = async () => {
  for (let i = 0; i < 4; i++) await nextTick()
}
const click = async (element: HTMLElement) => {
  element.click()
  await settle()
}

describe("what was on at the first render shows at once", () => {
  test("Collapsible and ToolCall", async () => {
    show(() => [
      h(Collapsible, { defaultOpen: true }, () => [
        h(CollapsibleTrigger, null, () => "Details"),
        h(CollapsibleContent, null, () => "Text"),
      ]),
      h(ToolCall, { title: "Search", input: "query", defaultOpen: true }),
      h(ToolCall, { title: "Read", input: "path" }),
    ])
    await settle()
    expect(initial("collapsible-content")).toEqual([true])
    expect(initial("tool-call-content")).toEqual([true])
    await click(slots("tool-call-header")[1])
    expect(initial("tool-call-content")).toEqual([true, false])
    await click(slots("collapsible-trigger")[0])
    await click(slots("collapsible-trigger")[0])
    expect(initial("collapsible-content")).toEqual([false])
  })

  test("Tree starts settled", async () => {
    show(() =>
      h(Tree, { "aria-label": "Files", defaultExpanded: ["src"] }, () => [
        h(TreeItem, { value: "src", label: "src" }, () => [h(TreeItem, { value: "app", label: "app.tsx" })]),
      ]),
    )
    await settle()
    expect(initial("tree-group")).toEqual([true])
    expect(slots("tree-group")[0].hasAttribute("data-settled")).toBe(true)
  })

  test("Checkbox and RadioGroup", async () => {
    show(() => [
      h(Checkbox, { "aria-label": "Preset", defaultChecked: true }),
      h(Checkbox, { "aria-label": "Empty" }),
      h(RadioGroup, { "aria-label": "Size", defaultValue: "a" }, () => [
        h(RadioGroupItem, { value: "a", "aria-label": "A" }),
        h(RadioGroupItem, { value: "b", "aria-label": "B" }),
      ]),
    ])
    await settle()
    expect(initial("checkbox-indicator")).toEqual([true])
    expect(initial("radio-group-indicator")).toEqual([true])
    await click(slots("checkbox")[1])
    expect(initial("checkbox-indicator")).toEqual([true, false])
    await click(slots("radio-group-item")[1])
    expect(slots("radio-group-item")[1].querySelector('[data-slot="radio-group-indicator"]')!.hasAttribute("data-initial")).toBe(false)
  })

  test("Tabs", async () => {
    show(() =>
      h(Tabs, { defaultValue: "a" }, () => [
        h(TabsList, { "aria-label": "Views" }, () => [
          h(TabsTrigger, { value: "a" }, () => "A"),
          h(TabsTrigger, { value: "b" }, () => "B"),
        ]),
        h(TabsContent, { value: "a" }, () => "One"),
        h(TabsContent, { value: "b" }, () => "Two"),
      ]),
    )
    await settle()
    expect(initial("tabs-content")).toEqual([true, false])
    slots("tabs-trigger")[1].dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }))
    await settle()
    expect(slots("tabs-content")[1].dataset.state).toBe("active")
    expect(initial("tabs-content")).toEqual([false, false])
  })
})

describe("MessageList", () => {
  const arriving = () =>
    slots("message-bubble")
      .filter((bubble) => !bubble.hasAttribute("data-initial"))
      .map((bubble) => bubble.dataset.value)
  const Chat = {
    props: { ids: { type: Array, required: true } },
    render(this: { ids: string[] }) {
      return h(MessageList, { label: "Chat" }, () => this.ids.map((id) => h(MessageBubble, { key: id, value: id }, () => id)))
    },
  }
  const open = async (ids: string[]) => {
    wrapper = mount(Chat as never, {
      props: { ids } as never,
      attachTo: document.body,
    })
    await settle()
    return async (next: string[]) => {
      await wrapper!.setProps({ ids: next } as never)
      await settle()
    }
  }

  test("opens in place, then only new messages arrive", async () => {
    const change = await open(["c", "d"])
    expect(arriving()).toEqual([])
    await change(["a", "b", "c", "d", "e"])
    expect(arriving()).toEqual(["e"])
  })

  test("another conversation shows at once, and the first message in an empty list arrives", async () => {
    const change = await open(["a", "b"])
    await change(["x", "y", "z"])
    expect(arriving()).toEqual([])
    await change([])
    await change(["first"])
    expect(arriving()).toEqual(["first"])
  })
})
