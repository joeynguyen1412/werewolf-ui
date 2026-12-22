import { IconPlus as RPlus } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RC from "@/registry/werewolf/ui/command"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

Element.prototype.scrollIntoView ||= () => {}

const imports = [ui("command", "Command", "CommandDialog", "CommandGroup", "CommandItem", "CommandSeparator"), `import IconPlus from "@tabler/icons-svelte-runes/icons/plus"`]
const items = `<CommandGroup heading="Workspace">
  <CommandItem value="create" keywords={["new", "add"]} shortcut="⌘N">{#snippet leadingIcon()}<IconPlus size={16} />{/snippet}Create project</CommandItem>
  <CommandItem value="archive" disabled>Archive project</CommandItem>
</CommandGroup>
<CommandSeparator />
<CommandGroup heading="Account"><CommandItem value="profile">Edit profile</CommandItem></CommandGroup>
<CommandItem value="help" textValue="Help">Help center</CommandItem>`
// On the server the search matches an option's words only from textValue; the browser reads them from the content.
const itemsWithText = items.replace('value="create" keywords', 'value="create" textValue="Create project" keywords').replace('value="profile">', 'value="profile" textValue="Edit profile">')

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
const react = (search: string) => (
  <RC.Command label="Find a workspace action" placeholder="Search workspace…" defaultSearch={search} className="max-w-sm">{reactItems}</RC.Command>
)
const svelte = (search: string, content: string) => sv(imports, `<Command label="Find a workspace action" placeholder="Search workspace…" defaultSearch="${search}" class="max-w-sm">${content}</Command>`)

describe("Command", () => {
  for (const search of ["", "new", "profile", "zzz"]) {
    test(`search "${search}"`, async () => {
      await expectParity(react(search), svelte(search, itemsWithText))
    })
    test(`search "${search}", in the browser`, async () => {
      await expectClientParity(react(search), svelte(search, items))
    })
  }

  test("a long list renders only the rows in view, with the highlighted one", async () => {
    const values = Array.from({ length: 150 }, (_, index) => `item ${index}`)
    await expectClientParity(
      <RC.Command label="Find">
        <RC.CommandGroup heading="Many">{values.map((value) => <RC.CommandItem key={value} value={value}>{value}</RC.CommandItem>)}</RC.CommandGroup>
      </RC.Command>,
      sv(imports, `<Command label="Find"><CommandGroup heading="Many">{#each p.values as value (value)}<CommandItem {value}>{value}</CommandItem>{/each}</CommandGroup></Command>`, `let p = $props()`),
      { props: { values } },
    )
  })

  test("arrow keys move the highlight past disabled options and wrap; Enter selects; typing filters", async () => {
    const chosen: string[] = []
    const searches: string[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<Command label="Find" onSearchChange={(value) => p.searches.push(value)}>
  <CommandItem value="create" onSelect={(value) => p.chosen.push(value)}>Create project</CommandItem>
  <CommandItem value="archive" disabled>Archive project</CommandItem>
  <CommandItem value="profile" onSelect={(value) => p.chosen.push(value)}>Edit profile</CommandItem>
</Command>`,
        `let p = $props()`,
      ),
      { chosen, searches },
    )
    const input = host.querySelector<HTMLInputElement>("input")!
    const key = (name: string) => {
      input.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }))
      flushSync()
    }
    const active = () => document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent?.trim()
    expect(active()).toBe("Create project")
    key("ArrowDown")
    expect(active()).toBe("Edit profile")
    key("ArrowDown")
    expect(active()).toBe("Create project")
    key("ArrowUp")
    key("Enter")
    expect(chosen).toEqual(["profile"])
    input.value = "cre"
    input.dispatchEvent(new Event("input", { bubbles: true }))
    flushSync()
    expect(searches).toEqual(["cre"])
    expect([...host.querySelectorAll("[data-slot=command-item]")].map((item) => item.textContent?.trim())).toEqual(["Create project"])
    destroy()
  })

  test("in a dialog: the search takes focus and choosing an option closes it", async () => {
    const opens: boolean[] = []
    const { destroy } = await mountSvelte(
      sv(
        imports,
        `<CommandDialog title="Workspace actions" defaultOpen onOpenChange={(open) => p.opens.push(open)}><Command label="Find an action"><CommandItem value="create">Create project</CommandItem></Command></CommandDialog>`,
        `let p = $props()`,
      ),
      { opens },
    )
    for (let i = 0; i < 50 && document.activeElement?.getAttribute("data-slot") !== "command-input"; i++) await new Promise((r) => setTimeout(r, 10))
    const input = document.querySelector<HTMLInputElement>("[data-slot=command-input]")!
    expect(document.activeElement).toBe(input)
    expect(document.querySelector("[data-slot=dialog-content]")!.className).toContain("transition-none")
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }))
    flushSync()
    expect(opens).toEqual([false])
    destroy()
    document.body.innerHTML = ""
  })
})
