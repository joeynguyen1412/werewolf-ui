import { describe, expect, test } from "vitest"
import { h, nextTick, ref } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconCopy as RCopy, IconDots as RDots, IconTrash as RTrash } from "@tabler/icons-react"
import { IconCopy as VCopy, IconDots as VDots, IconTrash as VTrash } from "@tabler/icons-vue"

import * as RB from "@/registry/werewolf/ui/button"
import * as RM from "@/registry/werewolf/ui/dropdown-menu"
import * as VB from "@/registry/werewolf/vue/ui/button"
import * as VM from "@/registry/werewolf/vue/ui/dropdown-menu"
import { expectClientParity, expectParity, shape, text } from "./helpers/parity"

// What the two primitives write on their own: their layer and focus bookkeeping, where the menu sits, and the
// highlight that follows focus.
const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id|data-reka-menu-content)$/

// React draws its menus inside a layer of its own (display: contents), which the Vue primitive does not need.
const normalize = (html: string) => html.replaceAll('<div data-slot="dropdown-menu-layer" class="contents pointer-events-auto">', "<div>")

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const trigger = (open: boolean) =>
  h(VM.DropdownMenuTrigger, { asChild: true }, () => h(VB.Button, { variant: "secondary", iconOnly: true, "aria-label": "More actions" }, () => h(VDots, { size: 16 })))

const actions = () => [
  h(VM.DropdownMenuItem, null, { "leading-icon": () => h(VCopy, { size: 16 }), default: () => "Duplicate" }),
  h(VM.DropdownMenuItem, { shortcut: "⌘D", inset: true }, () => "Rename"),
  h(VM.DropdownMenuSeparator),
  h(VM.DropdownMenuItem, { destructive: true }, { "leading-icon": () => h(VTrash, { size: 16 }), default: () => "Delete project" }),
  h(VM.DropdownMenuItem, { disabled: true }, () => "Team settings"),
]

describe("DropdownMenu", () => {
  test("closed: the trigger", async () => {
    await expectParity(
      <RM.DropdownMenu>
        <RM.DropdownMenuTrigger asChild>
          <RB.Button variant="secondary" iconOnly aria-label="More actions"><RDots size={16} /></RB.Button>
        </RM.DropdownMenuTrigger>
        <RM.DropdownMenuContent><RM.DropdownMenuItem>Rename</RM.DropdownMenuItem></RM.DropdownMenuContent>
      </RM.DropdownMenu>,
      VM.DropdownMenu,
      {},
      { default: () => [trigger(false), h(VM.DropdownMenuContent, null, () => h(VM.DropdownMenuItem, null, () => "Rename"))] },
      { ignore: IGNORE },
    )
  })

  test("open: items, icons, a shortcut, a separator, destructive and disabled", async () => {
    await expectClientParity(
      <RM.DropdownMenu open>
        <RM.DropdownMenuTrigger asChild>
          <RB.Button variant="secondary" iconOnly aria-label="More actions"><RDots size={16} /></RB.Button>
        </RM.DropdownMenuTrigger>
        <RM.DropdownMenuContent align="end" className="w-56">
          <RM.DropdownMenuItem leadingIcon={<RCopy size={16} />}>Duplicate</RM.DropdownMenuItem>
          <RM.DropdownMenuItem shortcut="⌘D" inset>Rename</RM.DropdownMenuItem>
          <RM.DropdownMenuSeparator />
          <RM.DropdownMenuItem destructive leadingIcon={<RTrash size={16} />}>Delete project</RM.DropdownMenuItem>
          <RM.DropdownMenuItem disabled>Team settings</RM.DropdownMenuItem>
        </RM.DropdownMenuContent>
      </RM.DropdownMenu>,
      VM.DropdownMenu,
      { open: true },
      { default: () => [trigger(true), h(VM.DropdownMenuContent, { align: "end", class: "w-56" }, actions)] },
      { ignore: IGNORE, normalize },
    )
  })

  test("open: a label, groups, checkbox and radio items", async () => {
    await expectClientParity(
      <RM.DropdownMenu open>
        <RM.DropdownMenuTrigger>View</RM.DropdownMenuTrigger>
        <RM.DropdownMenuContent>
          <RM.DropdownMenuLabel inset>Show</RM.DropdownMenuLabel>
          <RM.DropdownMenuGroup>
            <RM.DropdownMenuCheckboxItem checked>Grid</RM.DropdownMenuCheckboxItem>
            <RM.DropdownMenuCheckboxItem>Rulers</RM.DropdownMenuCheckboxItem>
            <RM.DropdownMenuCheckboxItem checked="indeterminate">Guides</RM.DropdownMenuCheckboxItem>
          </RM.DropdownMenuGroup>
          <RM.DropdownMenuSeparator />
          <RM.DropdownMenuRadioGroup value="edited">
            <RM.DropdownMenuRadioItem value="edited">Last edited</RM.DropdownMenuRadioItem>
            <RM.DropdownMenuRadioItem value="name" disabled>Name</RM.DropdownMenuRadioItem>
          </RM.DropdownMenuRadioGroup>
        </RM.DropdownMenuContent>
      </RM.DropdownMenu>,
      VM.DropdownMenu,
      { open: true },
      {
        default: () => [
          h(VM.DropdownMenuTrigger, null, () => "View"),
          h(VM.DropdownMenuContent, null, () => [
            h(VM.DropdownMenuLabel, { inset: true }, () => "Show"),
            h(VM.DropdownMenuGroup, null, () => [
              h(VM.DropdownMenuCheckboxItem, { checked: true }, () => "Grid"),
              h(VM.DropdownMenuCheckboxItem, null, () => "Rulers"),
              h(VM.DropdownMenuCheckboxItem, { checked: "indeterminate" }, () => "Guides"),
            ]),
            h(VM.DropdownMenuSeparator),
            h(VM.DropdownMenuRadioGroup, { value: "edited" }, () => [
              h(VM.DropdownMenuRadioItem, { value: "edited" }, () => "Last edited"),
              h(VM.DropdownMenuRadioItem, { value: "name", disabled: true }, () => "Name"),
            ]),
          ]),
        ],
      },
      { ignore: IGNORE, normalize },
    )
  })

  // React puts an open submenu before its parent in the page, Vue after it, so each menu is compared on its own.
  test("open: a link item and a submenu", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const ignore = new RegExp(`${IGNORE.source}|^(?:aria-haspopup|aria-expanded|data-state)$`)
    const menus = () =>
      ["dropdown-menu-content", "dropdown-menu-sub-content"].map((slot) => {
        const menu = document.querySelector(`[data-slot=${slot}]`)!
        return { shape: shape(menu.outerHTML, { ignore }), text: text(menu.outerHTML) }
      })

    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    await act(async () =>
      root.render(
        <RM.DropdownMenu open>
          <RM.DropdownMenuTrigger>File</RM.DropdownMenuTrigger>
          <RM.DropdownMenuContent>
            <RM.DropdownMenuItem asChild><a href="#profile">Profile</a></RM.DropdownMenuItem>
            <RM.DropdownMenuSub open>
              <RM.DropdownMenuSubTrigger leadingIcon={<RCopy size={16} />}>Export</RM.DropdownMenuSubTrigger>
              <RM.DropdownMenuSubContent>
                <RM.DropdownMenuItem>PNG</RM.DropdownMenuItem>
              </RM.DropdownMenuSubContent>
            </RM.DropdownMenuSub>
          </RM.DropdownMenuContent>
        </RM.DropdownMenu>,
      ),
    )
    const react = menus()
    await act(async () => root.unmount())
    document.body.innerHTML = ""

    const wrapper = mount(VM.DropdownMenu, {
      attachTo: document.body,
      props: { open: true },
      slots: {
        default: () => [
          h(VM.DropdownMenuTrigger, null, () => "File"),
          h(VM.DropdownMenuContent, null, () => [
            h(VM.DropdownMenuItem, { asChild: true }, () => h("a", { href: "#profile" }, "Profile")),
            h(VM.DropdownMenuSub, { open: true }, () => [
              h(VM.DropdownMenuSubTrigger, null, { "leading-icon": () => h(VCopy, { size: 16 }), default: () => "Export" }),
              h(VM.DropdownMenuSubContent, null, () => h(VM.DropdownMenuItem, null, () => "PNG")),
            ]),
          ]),
        ],
      },
    })
    for (let waited = 0; waited < 1000 && !document.querySelector("[data-slot=dropdown-menu-sub-content]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    const vue = menus()
    wrapper.unmount()
    document.body.innerHTML = ""
    expect(vue).toEqual(react)
  })

  test("choosing an item reports it and closes the menu; v-model:checked and v-model:value follow", async () => {
    const open = ref(true)
    const grid = ref(false)
    const sort = ref("edited")
    const chosen: string[] = []
    const wrapper = mount(
      {
        render: () =>
          h(VM.DropdownMenu, { open: open.value, "onUpdate:open": (next: boolean) => (open.value = next) }, () => [
            h(VM.DropdownMenuTrigger, null, () => "View"),
            h(VM.DropdownMenuContent, null, () => [
              h(VM.DropdownMenuItem, { onSelect: () => chosen.push("rename") }, () => "Rename"),
              h(VM.DropdownMenuCheckboxItem, { checked: grid.value, "onUpdate:checked": (next: boolean | "indeterminate") => (grid.value = next === true), onSelect: (event: Event) => event.preventDefault() }, () => "Grid"),
              h(VM.DropdownMenuRadioGroup, { value: sort.value, "onUpdate:value": (next: string | undefined) => (sort.value = next ?? "") }, () => [
                h(VM.DropdownMenuRadioItem, { value: "edited", onSelect: (event: Event) => event.preventDefault() }, () => "Last edited"),
                h(VM.DropdownMenuRadioItem, { value: "name", onSelect: (event: Event) => event.preventDefault() }, () => "Name"),
              ]),
            ]),
          ]),
      },
      { attachTo: document.body },
    )
    await flushPromises()
    const item = (label: string) => [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find((el) => el.textContent?.trim() === label)!
    item("Grid").click()
    await nextTick()
    expect(grid.value).toBe(true)
    expect(item("Grid").getAttribute("aria-checked")).toBe("true")
    item("Name").click()
    await nextTick()
    expect(sort.value).toBe("name")
    expect(open.value).toBe(true)
    item("Rename").click()
    await flushPromises()
    expect(chosen).toEqual(["rename"])
    expect(open.value).toBe(false)
    wrapper.unmount()
    document.body.innerHTML = ""
  })
})
