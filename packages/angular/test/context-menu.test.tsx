import { IconPencil as RPencil } from "@tabler/icons-react"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { afterEach, describe, expect, test, vi } from "vitest"

import * as RC from "@/registry/werewolf/ui/context-menu"
import { wait } from "./helpers/act"
import { angularOf, sameAsReact } from "./helpers/from-react"
import { mount, shape, text } from "./helpers/parity"

const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const area = "rounded-container border border-dashed border-border px-lg py-xl"
const file = (
  <RC.ContextMenu>
    <RC.ContextMenuTrigger className={area} aria-label="More actions for report.pdf">
      <p>report.pdf</p>
    </RC.ContextMenuTrigger>
    <RC.ContextMenuContent aria-label="File actions">
      <RC.ContextMenuLabel>View</RC.ContextMenuLabel>
      <RC.ContextMenuCheckboxItem checked>Pin to top</RC.ContextMenuCheckboxItem>
      <RC.ContextMenuRadioGroup value="name">
        <RC.ContextMenuRadioItem value="name">Name</RC.ContextMenuRadioItem>
        <RC.ContextMenuRadioItem value="date">Date</RC.ContextMenuRadioItem>
      </RC.ContextMenuRadioGroup>
      <RC.ContextMenuSeparator />
      <RC.ContextMenuItem leadingIcon={<RPencil size={16} />} shortcut="F2">Rename</RC.ContextMenuItem>
      <RC.ContextMenuItem disabled>Duplicate</RC.ContextMenuItem>
      <RC.ContextMenuSub>
        <RC.ContextMenuSubTrigger>Move to</RC.ContextMenuSubTrigger>
        <RC.ContextMenuSubContent>
          <RC.ContextMenuItem>Drafts</RC.ContextMenuItem>
        </RC.ContextMenuSubContent>
      </RC.ContextMenuSub>
      <RC.ContextMenuItem destructive>Delete</RC.ContextMenuItem>
    </RC.ContextMenuContent>
  </RC.ContextMenu>
)

afterEach(() => vi.unstubAllGlobals())

describe("ContextMenu", () => {
  for (const disabled of [false, true])
    test(`the trigger area${disabled ? ", disabled" : ""}`, async () => {
      await sameAsReact(
        <RC.ContextMenu>
          <RC.ContextMenuTrigger disabled={disabled} className={area} aria-label="More actions for report.pdf">
            <p>report.pdf</p>
          </RC.ContextMenuTrigger>
          <RC.ContextMenuContent aria-label="File actions">
            <RC.ContextMenuItem>Rename</RC.ContextMenuItem>
          </RC.ContextMenuContent>
        </RC.ContextMenu>,
        { ignore: IGNORE },
      )
    })

  test("a right click opens the same menu as React's", async () => {
    const rightClick = () => new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 })
    const trigger = () => document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!

    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    const root = createRoot(document.body.appendChild(document.createElement("div")))
    await React.act(async () => root.render(file))
    await React.act(async () => void trigger().dispatchEvent(rightClick()))
    const react = document.body.innerHTML.replaceAll('<div data-slot="dropdown-menu-layer" class="contents pointer-events-auto">', "<div>")
    await React.act(async () => root.unmount())
    document.body.innerHTML = ""

    const fixture = mount(await angularOf(file))
    const event = rightClick()
    trigger().dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    fixture.detectChanges()
    await wait(10)
    expect(trigger().getAttribute("aria-expanded")).toBe("true")
    const angular = document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, "")
    // React draws an empty span at the pointer to open the menu from; Angular opens it from the point itself.
    const parts = (html: string) => shape(html, { ignore: new RegExp(`${IGNORE.source}|^(?:aria-expanded|aria-haspopup|data-state)$`) }).filter((part) => part.slot !== "context-menu-anchor")
    expect(parts(angular), `Angular markup:\n${angular}\nReact markup:\n${react}`).toEqual(parts(react))
    expect(text(angular)).toBe(text(react))
  })
})
