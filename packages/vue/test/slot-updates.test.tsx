import { afterEach, describe, expect, test } from "vitest"
import { defineComponent, h, nextTick, shallowRef, type Component, type VNode } from "vue"
import { enableAutoUnmount, mount } from "@vue/test-utils"

import { Avatar } from "@/registry/werewolf/vue/ui/avatar"
import { AvatarStack } from "@/registry/werewolf/vue/ui/avatar-stack"
import { Button } from "@/registry/werewolf/vue/ui/button"
import { ButtonGroup } from "@/registry/werewolf/vue/ui/button-group"
import { Carousel } from "@/registry/werewolf/vue/ui/carousel"
import { ConversationList, ConversationListItem } from "@/registry/werewolf/vue/ui/conversation-list"
import { Field, FieldControl, FieldDescription, FieldError } from "@/registry/werewolf/vue/ui/field"
import { Input } from "@/registry/werewolf/vue/ui/input"
import { List, ListItem } from "@/registry/werewolf/vue/ui/list"
import { Navbar, NavbarLink, NavbarLinks, NavbarMenu } from "@/registry/werewolf/vue/ui/navbar"
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/registry/werewolf/vue/ui/resizable-panels"
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/registry/werewolf/vue/ui/sheet"
import { Sidebar, SidebarBrand, SidebarContent, SidebarGroup, SidebarItem, SidebarProvider, SidebarSection } from "@/registry/werewolf/vue/ui/sidebar"
import { SortableList, SortableListItem } from "@/registry/werewolf/vue/ui/sortable-list"
import { Timeline, TimelineItem } from "@/registry/werewolf/vue/ui/timeline"

enableAutoUnmount(afterEach)

/**
 * Mounts a parent that reads its data while it renders, as a template inside v-for or a scoped slot does: the slot closes
 * over plain values, so a new array reaches the component only as a new slot. Returns a setter for the data.
 */
function mountWith(first: string[], view: (items: string[]) => VNode) {
  const data = shallowRef(first)
  const wrapper = mount(
    defineComponent({
      setup: () => () => view(data.value),
    }),
    { attachTo: document.body },
  )
  const set = async (next: string[]) => {
    data.value = next
    await nextTick()
    await nextTick()
  }
  return { wrapper, set }
}
const slot = (nodes: () => unknown) => ({ default: nodes }) as Record<string, () => unknown>
const part = (type: Component, props: Record<string, unknown> | null, nodes: () => unknown) => h(type as never, props, slot(nodes) as never)

const texts: [string, (items: string[]) => VNode][] = [
  ["List", (items) => part(List, { label: "l" }, () => items.map((t) => h(ListItem, { key: t, title: t })))],
  ["ConversationList", (items) => part(ConversationList, { label: "l" }, () => items.map((t) => h(ConversationListItem, { key: t, title: t })))],
  ["Timeline", (items) => part(Timeline, null, () => items.map((t) => h(TimelineItem, { key: t, title: t })))],
  ["ButtonGroup", (items) => part(ButtonGroup, null, () => items.map((t) => part(Button, { key: t }, () => t)))],
  ["SortableList", (items) => part(SortableList, { label: "l" }, () => items.map((t) => part(SortableListItem, { key: t, value: t, label: t }, () => t)))],
  [
    "SidebarSection and SidebarItem",
    (items) =>
      part(SidebarProvider, null, () =>
        part(Sidebar, null, () => part(SidebarContent, null, () => part(SidebarSection, { label: "s" }, () => items.map((t, i) => part(SidebarItem, { key: i, value: String(i) }, () => t))))),
      ),
  ],
  [
    "SidebarGroup",
    (items) =>
      part(SidebarProvider, null, () =>
        part(Sidebar, null, () => part(SidebarContent, null, () => part(SidebarGroup, { label: "g", defaultOpen: true }, () => items.map((t, i) => part(SidebarItem, { key: i, value: String(i) }, () => t))))),
      ),
  ],
]

describe("content that changes in the slot", () => {
  for (const [name, view] of texts)
    test(`${name} shows the new content`, async () => {
      const { wrapper, set } = mountWith(["Old one", "Old two"], view)
      expect(wrapper.text()).toContain("Old one")
      await set(["New one", "New two", "New three"])
      for (const text of ["New one", "New two", "New three"]) expect(wrapper.text()).toContain(text)
      expect(wrapper.text()).not.toContain("Old")
    })

  test("NavbarMenu shows the new links", async () => {
    const { wrapper, set } = mountWith(["Old"], (items) =>
      part(Navbar, { label: "n" }, () => part(NavbarLinks, null, () => part(NavbarMenu, { label: "More" }, () => items.map((t) => part(NavbarLink, { key: t, href: "#" }, () => t))))),
    )
    await wrapper.find('[data-slot="navbar-submenu-trigger"]').trigger("click")
    // The popover mounts its panel a moment after the press.
    for (let waited = 0; waited < 1000 && !document.querySelector('[data-slot="navbar-submenu"]'); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    const links = () => [...document.querySelectorAll('[data-slot="navbar-submenu"] a')].map((a) => a.textContent)
    expect(links()).toEqual(["Old"])
    await set(["New", "Newer"])
    expect(links()).toEqual(["New", "Newer"])
  })

  test("SheetContent shows the new header, body and footer", async () => {
    const { set } = mountWith(["Old"], ([t]) =>
      part(Sheet, { open: true }, () => part(SheetContent, null, () => [part(SheetHeader, null, () => part(SheetTitle, null, () => `${t} title`)), h("p", `${t} body`), part(SheetFooter, null, () => `${t} footer`)])),
    )
    await set(["New"])
    const text = document.querySelector('[data-slot="sheet-content"]')!.textContent
    for (const area of ["title", "body", "footer"]) expect(text).toContain(`New ${area}`)
    expect(text).not.toContain("Old")
  })

  test("Carousel counts the new slides", async () => {
    const { wrapper, set } = mountWith(["a", "b"], (items) => part(Carousel, { label: "c" }, () => items.map((t) => h("div", { key: t }, t))))
    await set(["a", "b", "c", "d"])
    expect(wrapper.findAll('[data-slot="carousel-indicator"]')).toHaveLength(4)
    expect(wrapper.find("[aria-live]").text()).toBe("1 of 4")
  })

  test("AvatarStack counts the new avatars", async () => {
    const { wrapper, set } = mountWith(["An"], (items) => part(AvatarStack, { max: 2 }, () => items.map((t) => h(Avatar, { key: t, name: t, alt: "" }))))
    await set(["An", "Binh", "Chi"])
    expect(wrapper.findAll('[data-slot="avatar"]')).toHaveLength(2)
    expect(wrapper.find('[data-slot="avatar-stack-more"]').text()).toBe("+1")
  })

  test("ResizablePanelGroup shares its space with a new panel", async () => {
    const { wrapper, set } = mountWith(["a", "b"], (items) =>
      part(ResizablePanelGroup, null, () => items.flatMap((t, i) => [...(i > 0 ? [h(ResizableHandle, { key: `h${t}`, label: t })] : []), part(ResizablePanel, { key: t }, () => t)])),
    )
    await set(["a", "b", "c", "d"])
    const panels = wrapper.findAll<HTMLElement>('[data-slot="resizable-panel"]')
    expect(panels.map((panel) => panel.element.style.flexGrow)).toEqual(["25", "25", "25", "25"])
    expect(wrapper.findAll('[role="separator"]').map((handle) => handle.attributes("aria-controls"))).toEqual(panels.slice(0, 3).map((panel) => panel.attributes("id")))
  })

  test("FieldError and FieldDescription appear and describe the control", async () => {
    const { wrapper, set } = mountWith(["", ""], ([error, hint]) =>
      part(Field, null, () => [part(FieldControl, null, () => h(Input)), part(FieldDescription, null, () => hint), part(FieldError, null, () => error)]),
    )
    const input = wrapper.find("input")
    expect(input.attributes("aria-invalid")).toBeUndefined()
    await set(["Required", "Your full name"])
    expect(wrapper.text()).toContain("Required")
    expect(wrapper.text()).toContain("Your full name")
    expect(input.attributes("aria-invalid")).toBe("true")
    expect(input.attributes("aria-describedby")!.split(" ")).toHaveLength(2)
    await set(["", ""])
    expect(input.attributes("aria-invalid")).toBeUndefined()
    expect(input.attributes("aria-describedby")).toBeUndefined()
  })

  test("Sidebar finds a brand that arrives later", async () => {
    const { wrapper, set } = mountWith([], (items) => part(SidebarProvider, null, () => part(Sidebar, null, () => items.map((t) => h(SidebarBrand, { key: t, name: t })))))
    await set(["Werewolf"])
    expect(wrapper.find('[data-slot="sidebar"]').attributes("data-compact")).toBe("true")
  })
})
