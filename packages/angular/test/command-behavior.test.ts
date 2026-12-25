import { afterEach, describe, expect, test, vi } from "vitest"

import { Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut } from "@/registry/werewolf/angular/ui/command"
import { $, change, key, show, type, wait } from "./helpers/act"

afterEach(() => {
  document.body.innerHTML = ""
})

const PARTS = [Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut]
const search = () => $<HTMLInputElement>(document, '[data-slot="command-input"]')
const active = () => document.getElementById(search().getAttribute("aria-activedescendant") ?? "")?.textContent?.trim()
const options = () => [...document.querySelectorAll('[data-slot="command-item"]')].map((item) => item.textContent!.trim())

describe("Command", () => {
  const actions = (extra = {}) =>
    show(
      PARTS,
      `<ww-command label="Find" [loop]="loop" [(search)]="search" (keydown)="keydown($event)">
        <ww-command-item value="create" (select)="chosen.push($event)">{{ create }}</ww-command-item>
        <ww-command-item value="archive" disabled (select)="chosen.push($event)">Archive project</ww-command-item>
        @if (more) {<ww-command-group heading="More"><ww-command-item value="help" [keywords]="['support']" textValue="Help" /></ww-command-group>}
        <ww-command-item value="profile" (select)="chosen.push($event)">Edit profile</ww-command-item>
      </ww-command>`,
      { chosen: [] as string[], search: "", create: "Create project", more: false, loop: true, keydown: (_event: Event) => {}, ...extra },
    )

  test("arrow keys skip a disabled option and wrap, Enter selects, and typing filters", () => {
    const { state, draw, fixture } = actions()
    const press = (name: string, init?: KeyboardEventInit) => (key(search(), name, init), draw())
    expect(active()).toBe("Create project")
    press("ArrowDown")
    expect(active()).toBe("Edit profile")
    press("ArrowDown")
    expect(active()).toBe("Create project")
    press("ArrowUp")
    press("Enter")
    expect(state.chosen).toEqual(["profile"])
    press("Home")
    expect(active()).toBe("Create project")
    press("Enter", { isComposing: true })
    expect(state.chosen).toEqual(["profile"])
    type(search(), "CRE")
    draw()
    expect(state.search).toBe("CRE")
    expect(options()).toEqual(["Create project"])
    change(fixture, { search: "", loop: false })
    press("End")
    press("ArrowDown")
    expect(active()).toBe("Edit profile")
  })

  test("the list follows its items: a new one stands in its place, and other words match", () => {
    const { fixture } = actions({ search: "support" })
    expect($(document, '[data-slot="command-empty"]').textContent).toBe("No results found.")
    change(fixture, { more: true })
    expect(options()).toEqual(["Help"])
    change(fixture, { search: "" })
    expect(options()).toEqual(["Create project", "Archive project", "Help", "Edit profile"])
    change(fixture, { create: "Tạo dự án", search: "tạo" })
    expect(options()).toEqual(["Tạo dự án"])
  })

  test("a press selects, a disabled option does not, and the app's key handler can keep a key", () => {
    const { state, draw } = actions({ keydown: (event: Event) => event.preventDefault() })
    const [create, archive] = document.querySelectorAll<HTMLElement>('[data-slot="command-item"]')
    create.click()
    archive.click()
    expect(state.chosen).toEqual(["create"])
    key(search(), "ArrowDown")
    draw()
    expect(active()).toBe("Create project")
  })

  test("your own shortcut", () => {
    show(PARTS, `<ww-command label="Find"><ww-command-item value="new">New<ng-template #shortcut><kbd wwCommandShortcut aria-label="Command N">⌘N</kbd></ng-template></ww-command-item></ww-command>`)
    const shortcut = $(document, "kbd")
    expect([shortcut.dataset.slot, shortcut.dataset.size, shortcut.getAttribute("aria-label")]).toEqual(["command-shortcut", "sm", "Command N"])
    expect(options()).toEqual(["New⌘N"])
  })

  test("a long list draws the rows in view and the highlighted one", () => {
    const { draw } = show(PARTS, `<ww-command label="Open">@for (file of files; track file) {<ww-command-item [value]="file">File {{ file }}</ww-command-item>}</ww-command>`, { files: Array.from({ length: 300 }, (_, index) => `f${index}`) })
    const list = $(document, '[role="listbox"]')
    expect(options().length).toBeLessThan(20)
    key(search(), "End")
    draw()
    expect(active()).toBe("File f299")
    const last = $(document, "[data-highlighted]")
    expect([last.getAttribute("aria-posinset"), last.getAttribute("aria-setsize"), last.style.top]).toEqual(["300", "300", `${299 * 32}px`])
    list.scrollTop = 100 * 32
    list.dispatchEvent(new Event("scroll"))
    draw()
    expect(options()).toContain("File f100")
    expect(options()).not.toContain("File f0")
  })
})

describe("CommandDialog", () => {
  const palette = (extra = {}) =>
    show(
      PARTS,
      `<button id="opener" (click)="open = true">Open</button>
      <ww-command-dialog title="Workspace actions" [description]="description" [(open)]="open">
        <ng-template><ww-command label="Find"><ww-command-item value="create" (select)="chosen.push($event)">Create project</ww-command-item></ww-command></ng-template>
      </ww-command-dialog>`,
      { open: false, chosen: [] as string[], description: undefined as string | undefined, ...extra },
    )
  const panel = () => document.querySelector<HTMLElement>('[role="dialog"]')

  test("the search takes focus, choosing closes the palette, and focus goes back to what opened it", async () => {
    const { state, draw } = palette()
    $(document, "#opener").focus()
    $(document, "#opener").click()
    draw()
    draw()
    expect(document.activeElement).toBe(search())
    expect(panel()!.className).toContain("transition-none")
    expect([panel()!.hasAttribute("aria-describedby"), $(document, "h2").textContent]).toEqual([false, "Workspace actions"])
    type(search(), "cre")
    draw()
    key(search(), "Enter")
    draw()
    expect([state.open, state.chosen]).toEqual([false, ["create"]])
    await wait(20)
    draw()
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe($(document, "#opener"))
    $(document, "#opener").click()
    draw()
    draw()
    expect(search().value).toBe("")
  })

  test("Escape closes it, but not while an input method is composing", () => {
    const { state, draw } = palette({ open: true, description: "Pick one" })
    draw()
    expect(document.getElementById(panel()!.getAttribute("aria-describedby")!)!.textContent).toBe("Pick one")
    search().dispatchEvent(new Event("compositionstart", { bubbles: true }))
    key(search(), "Escape")
    expect(state.open).toBe(true)
    search().dispatchEvent(new Event("compositionend", { bubbles: true }))
    key(search(), "Escape")
    expect(state.open).toBe(false)
  })
})

test("a part outside a Command says so", () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  expect(() => show(PARTS, `<ww-command-item value="x">X</ww-command-item>`)).toThrow("CommandItem must be inside Command")
})
