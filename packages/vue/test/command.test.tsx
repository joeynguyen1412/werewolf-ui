import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconPlus as RPlus } from "@tabler/icons-react"
import { IconPlus as VPlus } from "@tabler/icons-vue"

import * as RC from "@/registry/werewolf/ui/command"
import * as VC from "@/registry/werewolf/vue/ui/command"
import { expectClientParity, expectParity } from "./helpers/parity"

Element.prototype.scrollIntoView ||= () => {}

const vueItems = () => [
  h(VC.CommandGroup, { heading: "Workspace" }, () => [
    h(VC.CommandItem, { value: "create", keywords: ["new", "add"], shortcut: "⌘N" }, { "leading-icon": () => h(VPlus, { size: 16 }), default: () => "Create project" }),
    h(VC.CommandItem, { value: "archive", disabled: true }, () => "Archive project"),
  ]),
  h(VC.CommandSeparator),
  h(VC.CommandGroup, { heading: "Account" }, () => [h(VC.CommandItem, { value: "profile" }, () => "Edit profile")]),
  h(VC.CommandItem, { value: "help", textValue: "Help" }, () => "Help center"),
]

const reactItems = [
  <RC.CommandGroup key="w" heading="Workspace">
    <RC.CommandItem value="create" keywords={["new", "add"]} shortcut="⌘N" leadingIcon={<RPlus size={16} />}>Create project</RC.CommandItem>
    <RC.CommandItem value="archive" disabled>Archive project</RC.CommandItem>
  </RC.CommandGroup>,
  <RC.CommandSeparator key="s" />,
  <RC.CommandGroup key="a" heading="Account">
    <RC.CommandItem value="profile">Edit profile</RC.CommandItem>
  </RC.CommandGroup>,
  <RC.CommandItem key="h" value="help" textValue="Help">Help center</RC.CommandItem>,
]

describe("Command", () => {
  for (const search of ["", "new", "profile", "zzz"])
    test(`search "${search}"`, async () => {
      await expectParity(
        <RC.Command label="Find a workspace action" placeholder="Search workspace…" defaultSearch={search} className="max-w-sm">{reactItems}</RC.Command>,
        VC.Command,
        { label: "Find a workspace action", placeholder: "Search workspace…", defaultSearch: search, class: "max-w-sm" },
        { default: vueItems },
      )
    })

  test("a long list renders only the rows in view, with the highlighted one", async () => {
    const values = Array.from({ length: 150 }, (_, index) => `item ${index}`)
    await expectClientParity(
      <RC.Command label="Find">
        <RC.CommandGroup heading="Many">{values.map((value) => <RC.CommandItem key={value} value={value}>{value}</RC.CommandItem>)}</RC.CommandGroup>
      </RC.Command>,
      VC.Command,
      { label: "Find" },
      { default: () => h(VC.CommandGroup, { heading: "Many" }, () => values.map((value) => h(VC.CommandItem, { value }, () => value))) },
    )
  })

  test("arrow keys move the highlight past disabled options and wrap; Enter selects; typing filters", async () => {
    const chosen: string[] = []
    const searches: string[] = []
    const wrapper = mount(VC.Command, {
      attachTo: document.body,
      props: { label: "Find", "onUpdate:search": (value: string) => searches.push(value) },
      slots: {
        default: () => [
          h(VC.CommandItem, { value: "create", onSelect: (value: string) => chosen.push(value) }, () => "Create project"),
          h(VC.CommandItem, { value: "archive", disabled: true }, () => "Archive project"),
          h(VC.CommandItem, { value: "profile", onSelect: (value: string) => chosen.push(value) }, () => "Edit profile"),
        ],
      },
    })
    const input = wrapper.get<HTMLInputElement>("input")
    const active = () => document.getElementById(input.attributes("aria-activedescendant")!)?.textContent
    expect(active()).toBe("Create project")
    await input.trigger("keydown", { key: "ArrowDown" })
    expect(active()).toBe("Edit profile")
    await input.trigger("keydown", { key: "ArrowDown" })
    expect(active()).toBe("Create project")
    await input.trigger("keydown", { key: "ArrowUp" })
    await input.trigger("keydown", { key: "Enter" })
    expect(chosen).toEqual(["profile"])
    await input.setValue("cre")
    expect(searches).toEqual(["cre"])
    expect(wrapper.findAll("[data-slot=command-item]").map((item) => item.text())).toEqual(["Create project"])
    wrapper.unmount()
    document.body.innerHTML = ""
  })

  test("in a dialog: the search takes focus and choosing an option closes it", async () => {
    const opens: boolean[] = []
    const wrapper = mount(VC.CommandDialog, {
      attachTo: document.body,
      props: { title: "Workspace actions", defaultOpen: true, "onUpdate:open": (open: boolean) => opens.push(open) },
      slots: { default: () => h(VC.Command, { label: "Find an action" }, () => [h(VC.CommandItem, { value: "create" }, () => "Create project")]) },
    })
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 20))
    const input = document.querySelector<HTMLInputElement>("[data-slot=command-input]")!
    expect(document.activeElement).toBe(input)
    expect(document.querySelector("[data-slot=dialog-content]")!.className).toContain("transition-none")
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    await nextTick()
    expect(opens).toEqual([false])
    wrapper.unmount()
    document.body.innerHTML = ""
  })
})
