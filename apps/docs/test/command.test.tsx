// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"
import spec from "../../../components/command.spec.json"
import { expectListNavigation } from "./helpers/keyboard"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { comboboxEmptyClassName } from "@/registry/werewolf/ui/combobox"
import { selectLabelClassName } from "@/registry/werewolf/ui/select"
import { Kbd, KbdGroup, kbdVariants } from "@/registry/werewolf/ui/kbd"
import { COMMAND_VIRTUAL_THRESHOLD, Command, CommandDialog, CommandGroup, CommandItem, CommandSeparator, CommandShortcut, commandClassName, commandInputClassName, commandItemClassName, commandSeparatorClassName } from "@/registry/werewolf/ui/command"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
beforeEach(() => {
  host = document.createElement("div")
  document.body.append(host)
  root = createRoot(host)
  Element.prototype.scrollIntoView ??= () => {}
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.restoreAllMocks()
})
function field() {
  const input = document.querySelector<HTMLInputElement>('[data-slot="command-input"]')
  if (!input) throw new Error("Command input is missing")
  return input
}
const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
const active = () => document.getElementById(field().getAttribute("aria-activedescendant") ?? "")
async function key(value: string, isComposing = false) {
  await act(async () => field().dispatchEvent(new KeyboardEvent("keydown", { key: value, isComposing, bubbles: true, cancelable: true })))
}
async function type(value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
  if (!setter) throw new Error("Native input value setter is missing")
  await act(async () => {
    setter.call(field(), value)
    field().dispatchEvent(new Event("input", { bubbles: true }))
  })
}
function Actions({ onSelect = () => {}, ...props }: Partial<React.ComponentProps<typeof Command>> & { onSelect?: (value: string) => void }) {
  return <Command label="Find an action" emptyText="No matching actions." {...props}>
    <CommandGroup heading="Workspace">
      <CommandItem value="create" keywords={["new", "add"]} onSelect={onSelect}>Create project</CommandItem>
      <CommandItem value="remove" disabled onSelect={onSelect}>Remove project</CommandItem>
    </CommandGroup>
    <CommandSeparator />
    <CommandGroup heading="Settings">
      <CommandItem value="profile" onSelect={onSelect}>Edit profile</CommandItem>
      <CommandItem value="theme" onSelect={onSelect}>Change theme</CommandItem>
    </CommandGroup>
  </Command>
}

describe("Command keyboard and search", () => {
  test("names input and list, keeps focus in the field and highlights a mounted result", async () => {
    await act(async () => root.render(<Actions />))
    await act(async () => field().focus())
    expect(field().getAttribute("aria-label")).toBe("Find an action")
    expect(document.getElementById(field().getAttribute("aria-controls") ?? "")?.getAttribute("role")).toBe("listbox")
    expect(active()?.textContent).toBe("Create project")
    await key("ArrowDown")
    expect(active()?.textContent).toBe("Edit profile")
    expect(document.activeElement).toBe(field())
  })
  test("search matches trimmed case-insensitive labels and keywords, and hides empty groups and separators", async () => {
    await act(async () => root.render(<Actions />))
    await type("  NEW  ")
    expect(options().map(o => o.textContent)).toEqual(["Create project"])
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(1)
    expect(document.querySelectorAll('[data-slot="command-separator"]')).toHaveLength(0)
    expect(active()?.textContent).toBe("Create project")
  })
  test("End, Home and arrows wrap enabled results; Enter activates exactly once", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Actions onSelect={pick} />))
    await key("End")
    expect(active()?.textContent).toBe("Change theme")
    await key("ArrowDown")
    expect(active()?.textContent).toBe("Create project")
    await key("ArrowUp")
    expect(active()?.textContent).toBe("Change theme")
    await key("Home")
    await key("Enter")
    expect(pick).toHaveBeenCalledExactlyOnceWith("create")
  })
  test("loop=false clamps navigation at the first and last enabled results", async () => {
    await act(async () => root.render(<Actions loop={false} />))
    await key("ArrowUp")
    expect(active()?.textContent).toBe("Create project")
    await key("End")
    await key("ArrowDown")
    expect(active()?.textContent).toBe("Change theme")
  })
  test("no matches clears active descendant and announces the empty status", async () => {
    await act(async () => root.render(<Actions />))
    await type("missing")
    expect(options()).toHaveLength(0)
    expect(field().hasAttribute("aria-activedescendant")).toBe(false)
    expect(document.querySelector('[role="status"]')?.textContent).toBe("No matching actions.")
  })
  test("an all-disabled list has no active result and cannot activate", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Command label="Actions"><CommandItem value="locked" disabled onSelect={pick}>Locked</CommandItem></Command>))
    expect(field().hasAttribute("aria-activedescendant")).toBe(false)
    await key("Enter")
    await act(async () => options()[0].click())
    expect(pick).not.toHaveBeenCalled()
  })
  test("pointer activation runs once and a disabled result remains inactive", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Actions onSelect={pick} />))
    await act(async () => options()[1].click())
    expect(pick).not.toHaveBeenCalled()
    await act(async () => options()[2].click())
    expect(pick).toHaveBeenCalledExactlyOnceWith("profile")
  })
  test("Enter while composing does not activate the highlighted result", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Actions onSelect={pick} />))
    await key("Enter", true)
    expect(pick).not.toHaveBeenCalled()
  })
  test("pointer activation is suppressed throughout IME composition", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Actions onSelect={pick} />))
    await act(async () => field().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })))
    await act(async () => options()[0].click())
    expect(pick).not.toHaveBeenCalled()
    await act(async () => field().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })))
    await act(async () => options()[0].click())
    expect(pick).toHaveBeenCalledExactlyOnceWith("create")
  })
  test("mounting or updating an unfocused inline list does not scroll the page", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView")
    await act(async () => root.render(<Actions />))
    expect(scroll).not.toHaveBeenCalled()
    await act(async () => root.render(<Actions search="profile" />))
    expect(scroll).not.toHaveBeenCalled()
    await act(async () => field().focus())
    await act(async () => root.render(<Actions />))
    await key("End")
    expect(scroll).toHaveBeenCalled()
  })
  test("controlled search reports changes without overriding the owner's value", async () => {
    const changed = vi.fn()
    await act(async () => root.render(<Actions search="profile" onSearchChange={changed} />))
    expect(options().map(o => o.textContent)).toEqual(["Edit profile"])
    await type("theme")
    expect(changed).toHaveBeenCalledWith("theme")
    expect(field().value).toBe("profile")
    expect(options().map(o => o.textContent)).toEqual(["Edit profile"])
  })
  test("removed or disabled highlighted results fall back to an enabled mounted result", async () => {
    await act(async () => root.render(<Actions />))
    await key("End")
    await act(async () => root.render(<Command label="Actions"><CommandItem value="first">First</CommandItem><CommandItem value="theme" disabled>Change theme</CommandItem></Command>))
    expect(active()?.textContent).toBe("First")
    expect(active()?.getAttribute("aria-selected")).toBe("true")
  })
  test("text shortcuts render one compact key hint", async () => {
    await act(async () => root.render(<Command label="Actions"><CommandItem value="new" shortcut="⌘ N">New project</CommandItem></Command>))
    expect(host.querySelectorAll("kbd")).toHaveLength(1)
    expect(host.querySelector("kbd")?.getAttribute("data-size")).toBe("sm")
    expect(host.querySelector("kbd")?.textContent).toBe("⌘ N")
  })
  test("a supplied CommandShortcut is rendered once, preserving its name and ref", async () => {
    const ref = React.createRef<HTMLElement>()
    await act(async () => root.render(<Command label="Actions"><CommandItem value="new" shortcut={<CommandShortcut ref={ref} aria-label="Command N">⌘ N</CommandShortcut>}>New project</CommandItem></Command>))
    expect(host.querySelectorAll("kbd")).toHaveLength(1)
    expect(host.querySelector("kbd kbd")).toBeNull()
    expect(ref.current).toBe(host.querySelector("kbd"))
    expect(ref.current?.getAttribute("aria-label")).toBe("Command N")
  })
  test("composed key hints retain their group without an extra keycap", async () => {
    await act(async () => root.render(<Command label="Actions"><CommandItem value="new" shortcut={<KbdGroup aria-label="Command N"><Kbd size="sm" aria-label="Command">⌘</Kbd><Kbd size="sm">N</Kbd></KbdGroup>}>New project</CommandItem></Command>))
    expect(host.querySelectorAll("kbd")).toHaveLength(2)
    expect(host.querySelector("kbd kbd")).toBeNull()
    expect(host.querySelector('[data-slot="kbd-group"]')?.getAttribute("aria-label")).toBe("Command N")
    await type("⌘")
    expect(options()).toHaveLength(0)
    await type("New")
    expect(options()).toHaveLength(1)
  })
  test("custom labels use textValue and shortcuts are excluded from searchable text", async () => {
    await act(async () => root.render(<Command label="Actions"><CommandItem value="profile" textValue="Account" shortcut="P"><strong>Profile</strong></CommandItem></Command>))
    await type("account")
    expect(options()).toHaveLength(1)
    await type("profile")
    expect(options()).toHaveLength(0)
  })
  test("arbitrary string identifiers produce distinct valid active descendants", async () => {
    const pick = vi.fn()
    await act(async () => root.render(<Command label="Actions">
      <CommandItem value={"\ud800"} onSelect={pick}>Malformed character</CommandItem>
      <CommandItem value={"\ufffd"}>Replacement character</CommandItem>
      <CommandItem value="two words / 🐺">Unicode action</CommandItem>
    </Command>))
    const ids = options().map(option => option.id)
    expect(new Set(ids).size).toBe(3)
    expect(ids.every(id => !/\s/.test(id))).toBe(true)
    expect(active()?.textContent).toBe("Malformed character")
    await key("Enter")
    expect(pick).toHaveBeenCalledExactlyOnceWith("\ud800")
    await key("End")
    expect(active()?.textContent).toBe("Unicode action")
  })
  test("forwards native attributes/ref and inline Escape remains available to its owner", async () => {
    const ref = React.createRef<HTMLDivElement>()
    const handler = vi.fn()
    await act(async () => root.render(<Command label="Actions" id="action-box" ref={ref} onKeyDown={handler}><CommandItem value="first">First</CommandItem></Command>))
    await key("Escape")
    expect(ref.current?.id).toBe("action-box")
    expect(handler).toHaveBeenCalledOnce()
  })
})

describe("CommandDialog", () => {
  function Palette() {
    const [open, setOpen] = React.useState(false)
    return <><button onClick={() => setOpen(true)}>Open commands</button><CommandDialog title="Workspace actions" open={open} onOpenChange={setOpen}><Actions /></CommandDialog></>
  }
  async function openPalette() {
    const button = host.querySelector("button")
    if (!button) throw new Error("Palette trigger is missing")
    await act(async () => { button.focus(); button.click() })
    return button
  }
  test("focuses search, names the dialog and restores external trigger focus on Escape", async () => {
    await act(async () => root.render(<Palette />))
    const trigger = await openPalette()
    expect(document.querySelector('[role="dialog"]')?.getAttribute("aria-labelledby")).toBeTruthy()
    expect(document.activeElement).toBe(field())
    await key("Escape")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger))
  })
  test("activation closes the dialog and reopening resets uncontrolled search", async () => {
    await act(async () => root.render(<Palette />))
    await openPalette()
    await type("profile")
    await key("Enter")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await openPalette()
    expect(field().value).toBe("")
    expect(options()).toHaveLength(4)
  })
  test("Escape cancels composition without dismissing the dialog, then closes normally", async () => {
    await act(async () => root.render(<Palette />))
    await openPalette()
    await act(async () => field().dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true })))
    await key("Escape")
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await act(async () => field().dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })))
    await key("Escape", true)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await key("Escape")
    expect(document.querySelector('[role="dialog"]')).toBeNull()
  })
  test("a nonmodal dialog preserves focus on an outside control after dismissal", async () => {
    function NonModalPalette() {
      const [open, setOpen] = React.useState(false)
      return <><button onClick={() => setOpen(true)}>Open commands</button><button id="outside">Other action</button>
        <CommandDialog modal={false} title="Actions" open={open} onOpenChange={setOpen}><Actions /></CommandDialog></>
    }
    await act(async () => root.render(<NonModalPalette />))
    await openPalette()
    const outside = document.getElementById("outside")
    if (!outside) throw new Error("Outside control is missing")
    await act(async () => outside.focus())
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await vi.waitFor(() => expect(document.activeElement).toBe(outside))
  })
})

export function CommandNeedsNames() {
  return <>
    {/* @ts-expect-error the search field requires its label */}
    <Command><CommandItem value="first">First</CommandItem></Command>
    {/* @ts-expect-error the dialog requires a title */}
    <CommandDialog><Command label="Actions" /></CommandDialog>
  </>
}

// Spec binding coverage uses the class vocabulary of the same composed parts.

test("Command applies every token bound by its spec", () => {
  const classes = (value: string) => new Set(value.split(/\s+/))
  const byPart: Record<string, Set<string>> = {
    content: classes(commandClassName), root: classes(commandItemClassName), icon: classes(commandItemClassName),
    control: classes(commandInputClassName), placeholder: classes(commandInputClassName),
    groupLabel: classes(selectLabelClassName), separator: classes(commandSeparatorClassName),
    empty: classes(comboboxEmptyClassName), shortcut: classes(kbdVariants({ size: "sm" })),
  }
  const missing = bindingsFor(spec as ComponentSpec, {}).filter(binding => !byPart[binding.part]?.has(binding.className))
  expect(missing.map(binding => `${binding.part}: ${binding.className}`)).toEqual([])
  const tokenUtility = /^(?:bg-(?:background|accent|danger|success|warning)|text-(?:text|icon|input|xs|sm|md|lg|xl)|border(?:$|-border)|rounded-|font-(?:sans|mono|regular|medium|semibold)|[ph]-(?:xs|sm|md|lg|xl)|(?:px|py|gap)-(?:xs|sm|md|lg|xl)|h-element|overlay-|focus-ring|duration-|ease-|scale-pressed)/
  const bindings = bindingsFor(spec as ComponentSpec, {})
  const undocumented = Object.entries(byPart).filter(([part]) => part !== "icon" && part !== "placeholder").flatMap(([part, utilities]) => {
    const parts = part === "root" ? ["root", "icon"] : part === "control" ? ["control", "placeholder"] : [part]
    return [...utilities].filter(utility => tokenUtility.test(utility.split(":").at(-1) ?? "") && !bindings.some(binding => parts.includes(binding.part) && binding.className === utility))
      .map(utility => `${part}: ${utility}`)
  })
  expect(undocumented).toEqual([])
})

describe("Command shared keyboard behaviors", () => {
  test("arrows, Home and End move the active option and loop at the ends", async () => {
    await act(async () => root.render(<Actions />))
    await act(async () => field().focus())
    await expectListNavigation(field(), () => options().filter(option => option.getAttribute("aria-disabled") !== "true"), { loop: true })
  })
})

describe("Command with a long list", () => {
  const Many = ({ count, onSelect = () => {} }: { count: number; onSelect?: (value: string) => void }) => {
    const half = Math.ceil(count / 2)
    const items = (from: number, to: number) =>
      Array.from({ length: to - from }, (_, i) => <CommandItem key={from + i} value={`file-${from + i}`} onSelect={onSelect}>{`File ${from + i}`}</CommandItem>)
    return <Command label="Open a file">
      <CommandGroup heading="Recent">{items(0, half)}</CommandGroup>
      <CommandSeparator />
      <CommandGroup heading="All files">{items(half, count)}</CommandGroup>
    </Command>
  }
  const list = () => document.querySelector<HTMLElement>('[data-slot="command-list"]')!

  test(`at ${COMMAND_VIRTUAL_THRESHOLD} options every row renders, in groups`, async () => {
    await act(async () => root.render(<Many count={COMMAND_VIRTUAL_THRESHOLD} />))
    expect(list().hasAttribute("data-virtual")).toBe(false)
    expect(options()).toHaveLength(COMMAND_VIRTUAL_THRESHOLD)
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(2)
    expect(options()[0].hasAttribute("aria-setsize")).toBe(false)
  })

  test("above the threshold only the rows in and near view render, each saying where it sits", async () => {
    await act(async () => root.render(<Many count={500} />))
    expect(list().hasAttribute("data-virtual")).toBe(true)
    expect(options().length).toBeGreaterThan(5)
    expect(options().length).toBeLessThan(30)
    expect(options()[0].getAttribute("aria-setsize")).toBe("500")
    expect(options()[0].getAttribute("aria-posinset")).toBe("1")
    expect(document.querySelector('[data-slot="command-label"]')?.textContent).toBe("Recent")
    // The spacer is as tall as every row together: 500 options, two headings and one separator, from the estimates.
    expect(document.querySelector<HTMLElement>('[data-slot="command-spacer"]')!.style.height).toBe(`${500 * 32 + 2 * 28 + 9}px`)
  })

  test("the highlighted option stays in the page wherever it is, and Enter runs it", async () => {
    const onSelect = vi.fn()
    await act(async () => root.render(<Many count={500} onSelect={onSelect} />))
    await key("End")
    expect(active()?.textContent).toBe("File 499")
    expect(active()?.getAttribute("aria-posinset")).toBe("500")
    await key("Enter")
    expect(onSelect).toHaveBeenCalledWith("file-499")
    await key("Home")
    expect(active()?.textContent).toBe("File 0")
  })

  test("scrolling the list mounts the rows that come into view", async () => {
    await act(async () => root.render(<Many count={500} />))
    expect(options().some(option => option.textContent === "File 300")).toBe(false)
    const element = list()
    Object.defineProperty(element, "scrollTop", { configurable: true, value: 300 * 32 })
    await act(async () => void element.dispatchEvent(new Event("scroll")))
    expect(options().some(option => option.textContent === "File 300")).toBe(true)
    expect(options().some(option => option.textContent === "File 1")).toBe(false)
  })

  // The name of an option's group, read the way assistive tech does: from the element its aria-labelledby points at.
  const groupName = (option: HTMLElement) => {
    const group = option.closest<HTMLElement>('[role="group"]')
    const labelledBy = group?.getAttribute("aria-labelledby")
    return labelledBy ? document.getElementById(labelledBy)?.textContent : undefined
  }

  test("mounted options sit in a group named by its heading", async () => {
    await act(async () => root.render(<Many count={500} />))
    expect(options().every(option => groupName(option) === "Recent")).toBe(true)
    // Only a group with mounted options is in the page.
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(1)
  })

  test("group name is accessible when scrolled to the middle of a group", async () => {
    await act(async () => root.render(<Many count={500} />))
    const element = list()
    Object.defineProperty(element, "scrollTop", { configurable: true, value: 400 * 32 })
    await act(async () => void element.dispatchEvent(new Event("scroll")))
    const file400 = options().find(option => option.textContent === "File 400")!
    expect(file400).toBeDefined()
    // The heading of All files is far above the view, and still in the page for the group to point at.
    expect(groupName(file400)).toBe("All files")
    const heading = document.getElementById(file400.closest('[role="group"]')!.getAttribute("aria-labelledby")!)!
    expect(heading.getAttribute("data-slot")).toBe("command-label")
    expect(options().filter(option => option.textContent !== "File 0").every(option => groupName(option) === "All files")).toBe(true)
    // The highlighted File 0 stays in the page, in its own Recent group with its heading.
    expect(groupName(options().find(option => option.textContent === "File 0")!)).toBe("Recent")
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(2)
  })

  test("a search that leaves the threshold or fewer goes back to every row in groups", async () => {
    await act(async () => root.render(<Many count={500} />))
    await type("File 49")
    // File 49 and File 490 to 499.
    expect(list().hasAttribute("data-virtual")).toBe(false)
    expect(options().map(option => option.textContent)).toEqual(["File 49", ...Array.from({ length: 10 }, (_, i) => `File ${490 + i}`)])
    expect(document.querySelectorAll('[role="group"]')).toHaveLength(2)
  })
})
