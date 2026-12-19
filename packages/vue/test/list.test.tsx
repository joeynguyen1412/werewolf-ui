import { describe, expect, test, vi } from "vitest"
import { h, ref } from "vue"
import { mount } from "@vue/test-utils"
import { IconTrash as RTrash, IconUser as RUser } from "@tabler/icons-react"
import { IconTrash as VTrash, IconUser as VUser } from "@tabler/icons-vue"

import { List as RList, ListItem as RItem } from "@/registry/werewolf/ui/list"
import { Badge as RBadge } from "@/registry/werewolf/ui/badge"
import { List as VList, ListItem as VItem } from "@/registry/werewolf/vue/ui/list"
import { Badge as VBadge } from "@/registry/werewolf/vue/ui/badge"
import { expectParity } from "./helpers/parity"

const noop = () => {}

describe("List", () => {
  for (const variant of ["grouped", "cards"] as const)
    test(`${variant}: link, button, static, disabled, chevron`, async () => {
      await expectParity(
        <RList label="Customers" variant={variant}>
          <RItem href="/a" title="Acme" supporting="12 orders" leading={<RUser />} trailing={<RBadge>New</RBadge>} chevron selected />
          <RItem onPress={noop} title="Globex" />
          <RItem title="Initech" supporting="Static" />
          <RItem href="/d" title="Disabled link" disabled />
          <RItem onPress={noop} title="Disabled button" disabled />
        </RList>,
        VList,
        { label: "Customers", variant },
        {
          default: () => [
            h(VItem, { href: "/a", title: "Acme", supporting: "12 orders", chevron: true, selected: true }, { leading: () => h(VUser), trailing: () => h(VBadge, null, () => "New") }),
            h(VItem, { onPress: noop, title: "Globex" }),
            h(VItem, { title: "Initech", supporting: "Static" }),
            h(VItem, { href: "/d", title: "Disabled link", disabled: true }),
            h(VItem, { onPress: noop, title: "Disabled button", disabled: true }),
          ],
        },
        { ignore: /^aria-labelledby$/ },
      )
    })

  test("selection mode", async () => {
    await expectParity(
      <RList label="Pick" selectionMode>
        <RItem title="One" selected onSelectedChange={noop} chevron />
        <RItem title="Two" disabled />
      </RList>,
      VList,
      { label: "Pick", selectionMode: true },
      { default: () => [h(VItem, { title: "One", selected: true, chevron: true }), h(VItem, { title: "Two", disabled: true })] },
    )
  })

  test("swipe actions", async () => {
    await expectParity(
      <RList label="Mail">
        <RItem onPress={noop} title="Hello" leadingActions={[{ label: "Read", onPress: noop }]} trailingActions={[{ label: "Delete", tone: "danger", icon: <RTrash />, onPress: noop }]} />
      </RList>,
      VList,
      { label: "Mail" },
      {
        default: () => [
          h(VItem, { onPress: noop, title: "Hello", leadingActions: [{ label: "Read", onPress: noop }], trailingActions: [{ label: "Delete", tone: "danger", icon: VTrash, onPress: noop }] }),
        ],
      },
    )
  })

  test("the row and its checkbox toggle selection once", async () => {
    const selected = ref(false)
    const wrapper = mount(() =>
      h(VList, { label: "Pick", selectionMode: true }, () => [
        h(VItem, { title: "One", selected: selected.value, "onUpdate:selected": (value: boolean) => (selected.value = value) }),
      ]),
    )
    await wrapper.find('[data-slot="list-item"]').trigger("click")
    expect(selected.value).toBe(true)
    await wrapper.find('[data-slot="checkbox"]').trigger("click")
    expect(selected.value).toBe(false)
    expect(wrapper.find('[data-slot="checkbox"]').attributes("aria-labelledby")).toBe(wrapper.find('[data-slot="list-title"]').attributes("id"))
  })

  test("a swipe opens the trailing actions and a press closes the row", async () => {
    const remove = vi.fn()
    const press = vi.fn()
    const wrapper = mount(VList, {
      props: { label: "Mail" },
      slots: { default: () => [h(VItem, { onPress: press, title: "Hello", trailingActions: [{ label: "Delete", onPress: remove }] })] },
    })
    const fg = wrapper.find('[data-slot="list-swipe-foreground"]')
    const pointer = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 0, button: 0 })
      Object.assign(event, { pointerId: 1, isPrimary: true })
      fg.element.dispatchEvent(event)
    }
    pointer("pointerdown", 200)
    pointer("pointermove", 100)
    pointer("pointerup", 100)
    await wrapper.vm.$nextTick()
    expect(fg.attributes("style")).toContain("translate3d(-76px")
    // The click that ends the drag, then a press on the open row, close it without pressing it.
    await wrapper.find('[data-slot="list-item"]').trigger("click")
    expect(fg.attributes("style")).toContain("translate3d(-76px")
    await wrapper.find('[data-slot="list-item"]').trigger("click")
    expect(fg.attributes("style")).toBeUndefined()
    expect(press).not.toHaveBeenCalled()
    await wrapper.find('[data-slot="list-item"]').trigger("click")
    expect(press).toHaveBeenCalledTimes(1)
    await wrapper.find('[data-slot="list-swipe-action"]').trigger("click")
    expect(remove).toHaveBeenCalledTimes(1)
  })
})
