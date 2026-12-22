import { IconCopy as RCopy, IconDots as RDots, IconTrash as RTrash } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RB from "@/registry/werewolf/ui/button"
import * as RM from "@/registry/werewolf/ui/dropdown-menu"
import { expectClientParity, expectParity, mountSvelte, sv, ui } from "./helpers/parity"

// What the primitives write on their own: their layer and focus bookkeeping, where the menu sits, and the highlight
// that follows focus.
const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id)$/
// React draws its menus inside a layer of its own (display: contents), which the Svelte primitive does not need.
const normalize = (html: string) => html.replaceAll('<div data-slot="dropdown-menu-layer" class="contents pointer-events-auto">', "<div>")

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const menu = ui("dropdown-menu", "DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuItem", "DropdownMenuSeparator", "DropdownMenuLabel", "DropdownMenuGroup", "DropdownMenuCheckboxItem", "DropdownMenuRadioGroup", "DropdownMenuRadioItem", "DropdownMenuSub", "DropdownMenuSubTrigger", "DropdownMenuSubContent")
const imports = [menu, ui("button", "Button"), `import IconDots from "@tabler/icons-svelte-runes/icons/dots"`, `import IconCopy from "@tabler/icons-svelte-runes/icons/copy"`, `import IconTrash from "@tabler/icons-svelte-runes/icons/trash"`]
const trigger = `<DropdownMenuTrigger>{#snippet child({ props })}<Button {...props} variant="secondary" iconOnly aria-label="More actions"><IconDots size={16} /></Button>{/snippet}</DropdownMenuTrigger>`
const reactTrigger = (
  <RM.DropdownMenuTrigger asChild>
    <RB.Button variant="secondary" iconOnly aria-label="More actions"><RDots size={16} /></RB.Button>
  </RM.DropdownMenuTrigger>
)

describe("DropdownMenu", () => {
  test("closed: the trigger", async () => {
    await expectParity(
      <RM.DropdownMenu>
        {reactTrigger}
        <RM.DropdownMenuContent><RM.DropdownMenuItem>Rename</RM.DropdownMenuItem></RM.DropdownMenuContent>
      </RM.DropdownMenu>,
      sv(imports, `<DropdownMenu>${trigger}<DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem></DropdownMenuContent></DropdownMenu>`),
      { ignore: new RegExp(`${IGNORE.source}|^(?:aria-haspopup|aria-expanded|data-state)$`) },
    )
  })

  test("open: items, icons, a shortcut, a separator, destructive and disabled", async () => {
    await expectClientParity(
      <RM.DropdownMenu open>
        {reactTrigger}
        <RM.DropdownMenuContent align="end" className="w-56">
          <RM.DropdownMenuItem leadingIcon={<RCopy size={16} />}>Duplicate</RM.DropdownMenuItem>
          <RM.DropdownMenuItem shortcut="⌘D" inset>Rename</RM.DropdownMenuItem>
          <RM.DropdownMenuSeparator />
          <RM.DropdownMenuItem destructive leadingIcon={<RTrash size={16} />}>Delete project</RM.DropdownMenuItem>
          <RM.DropdownMenuItem disabled>Team settings</RM.DropdownMenuItem>
        </RM.DropdownMenuContent>
      </RM.DropdownMenu>,
      sv(
        imports,
        `<DropdownMenu open>${trigger}<DropdownMenuContent align="end" class="w-56">
  <DropdownMenuItem>{#snippet leadingIcon()}<IconCopy size={16} />{/snippet}Duplicate</DropdownMenuItem>
  <DropdownMenuItem shortcut="⌘D" inset>Rename</DropdownMenuItem>
  <DropdownMenuSeparator />
  <DropdownMenuItem destructive>{#snippet leadingIcon()}<IconTrash size={16} />{/snippet}Delete project</DropdownMenuItem>
  <DropdownMenuItem disabled>Team settings</DropdownMenuItem>
</DropdownMenuContent></DropdownMenu>`,
      ),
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
      sv(
        imports,
        `<DropdownMenu open><DropdownMenuTrigger>View</DropdownMenuTrigger><DropdownMenuContent>
  <DropdownMenuLabel inset>Show</DropdownMenuLabel>
  <DropdownMenuGroup>
    <DropdownMenuCheckboxItem checked>Grid</DropdownMenuCheckboxItem>
    <DropdownMenuCheckboxItem>Rulers</DropdownMenuCheckboxItem>
    <DropdownMenuCheckboxItem indeterminate>Guides</DropdownMenuCheckboxItem>
  </DropdownMenuGroup>
  <DropdownMenuSeparator />
  <DropdownMenuRadioGroup value="edited">
    <DropdownMenuRadioItem value="edited">Last edited</DropdownMenuRadioItem>
    <DropdownMenuRadioItem value="name" disabled>Name</DropdownMenuRadioItem>
  </DropdownMenuRadioGroup>
</DropdownMenuContent></DropdownMenu>`,
      ),
      { ignore: IGNORE, normalize },
    )
  })

  test("choosing an item reports it and closes the menu; bind:checked and bind:value follow", async () => {
    const chosen: string[] = []
    const { host, destroy } = await mountSvelte(
      sv(
        imports,
        `<DropdownMenu bind:open><DropdownMenuTrigger>View</DropdownMenuTrigger><DropdownMenuContent>
  <DropdownMenuItem onSelect={() => p.chosen.push("rename")}>Rename</DropdownMenuItem>
  <DropdownMenuCheckboxItem bind:checked={grid} onSelect={(event) => event.preventDefault()}>Grid</DropdownMenuCheckboxItem>
  <DropdownMenuRadioGroup bind:value={sort}>
    <DropdownMenuRadioItem value="edited" onSelect={(event) => event.preventDefault()}>Last edited</DropdownMenuRadioItem>
    <DropdownMenuRadioItem value="name" onSelect={(event) => event.preventDefault()}>Name</DropdownMenuRadioItem>
  </DropdownMenuRadioGroup>
</DropdownMenuContent></DropdownMenu><output>{String(open)} {String(grid)} {sort}</output>`,
        `let p = $props()\nlet open = $state(true)\nlet grid = $state(false)\nlet sort = $state("edited")`,
      ),
      { chosen },
      document.body.appendChild(document.createElement("div")),
    )
    for (let i = 0; i < 50 && !document.querySelector("[role^=menuitem]"); i++) await new Promise((r) => setTimeout(r, 10))
    const item = (label: string) => [...document.querySelectorAll<HTMLElement>("[role^=menuitem]")].find((el) => el.textContent?.trim() === label)!
    const press = (label: string) => {
      const el = item(label)
      el.dispatchEvent(Object.assign(new MouseEvent("pointerdown", { bubbles: true }), { pointerType: "mouse" }))
      el.dispatchEvent(Object.assign(new MouseEvent("pointerup", { bubbles: true }), { pointerType: "mouse" }))
      el.click()
      flushSync()
    }
    press("Grid")
    expect(host.querySelector("output")!.textContent).toBe("true true edited")
    expect(item("Grid").getAttribute("aria-checked")).toBe("true")
    press("Name")
    expect(host.querySelector("output")!.textContent).toBe("true true name")
    press("Rename")
    await new Promise((r) => setTimeout(r, 20))
    flushSync()
    expect(chosen).toEqual(["rename"])
    expect(host.querySelector("output")!.textContent).toBe("false true name")
    destroy()
  })
})
