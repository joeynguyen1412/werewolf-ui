import { IconPencil as RPencil } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync } from "svelte"

import * as RC from "@/registry/werewolf/ui/context-menu"
import { expectParity, mountSvelte, shape, sv, text, ui } from "./helpers/parity"

const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id|data-starting-style)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const area = "rounded-container border border-dashed border-border px-lg py-xl"
const imports = [
  ui("context-menu", "ContextMenu", "ContextMenuTrigger", "ContextMenuContent", "ContextMenuItem", "ContextMenuCheckboxItem", "ContextMenuLabel", "ContextMenuSeparator"),
  `import IconPencil from "@tabler/icons-svelte-runes/icons/pencil"`,
]
const content = `<ContextMenuContent aria-label="File actions">
  <ContextMenuLabel>View</ContextMenuLabel>
  <ContextMenuCheckboxItem checked>Pin to top</ContextMenuCheckboxItem>
  <ContextMenuSeparator />
  <ContextMenuItem shortcut="F2">{#snippet leadingIcon()}<IconPencil size={16} />{/snippet}Rename</ContextMenuItem>
  <ContextMenuItem disabled>Duplicate</ContextMenuItem>
  <ContextMenuItem destructive>Delete</ContextMenuItem>
</ContextMenuContent>`

const wait = (ms = 10) => new Promise((resolve) => setTimeout(resolve, ms))

describe("ContextMenu", () => {
  for (const disabled of [false, true])
    test(`the trigger area${disabled ? ", disabled" : ""}`, async () => {
      await expectParity(
        <RC.ContextMenu>
          <RC.ContextMenuTrigger disabled={disabled} className={area} aria-label="More actions for report.pdf">
            <p>report.pdf</p>
          </RC.ContextMenuTrigger>
          <RC.ContextMenuContent aria-label="File actions">
            <RC.ContextMenuItem>Rename</RC.ContextMenuItem>
          </RC.ContextMenuContent>
        </RC.ContextMenu>,
        sv(
          imports,
          `<ContextMenu><ContextMenuTrigger disabled={${disabled}} class="${area}" aria-label="More actions for report.pdf"><p>report.pdf</p></ContextMenuTrigger><ContextMenuContent aria-label="File actions"><ContextMenuItem>Rename</ContextMenuItem></ContextMenuContent></ContextMenu>`,
        ),
        { ignore: IGNORE },
      )
    })

  test("a right click opens the same menu as React's, at the pointer", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

    const reactHost = document.createElement("div")
    document.body.append(reactHost)
    const root = createRoot(reactHost)
    await act(async () =>
      root.render(
        <RC.ContextMenu>
          <RC.ContextMenuTrigger className={area} aria-label="More actions for report.pdf"><p>report.pdf</p></RC.ContextMenuTrigger>
          <RC.ContextMenuContent aria-label="File actions">
            <RC.ContextMenuLabel>View</RC.ContextMenuLabel>
            <RC.ContextMenuCheckboxItem checked>Pin to top</RC.ContextMenuCheckboxItem>
            <RC.ContextMenuSeparator />
            <RC.ContextMenuItem leadingIcon={<RPencil size={16} />} shortcut="F2">Rename</RC.ContextMenuItem>
            <RC.ContextMenuItem disabled>Duplicate</RC.ContextMenuItem>
            <RC.ContextMenuItem destructive>Delete</RC.ContextMenuItem>
          </RC.ContextMenuContent>
        </RC.ContextMenu>,
      ),
    )
    await act(async () => {
      document.querySelector("[data-slot=context-menu-trigger]")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 }))
    })
    const react = document.body.innerHTML.replaceAll('<div data-slot="dropdown-menu-layer" class="contents pointer-events-auto">', "<div>")
    await act(async () => root.unmount())
    document.body.innerHTML = ""

    const opened: boolean[] = []
    const { destroy } = await mountSvelte(
      sv(imports, `<ContextMenu onOpenChange={(open) => p.opened.push(open)}><ContextMenuTrigger class="${area}" aria-label="More actions for report.pdf"><p>report.pdf</p></ContextMenuTrigger>${content}</ContextMenu>`, `let p = $props()`),
      { opened },
    )
    await wait()
    const trigger = document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 })
    trigger.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    flushSync()
    for (let i = 0; i < 50 && !document.querySelector("[role^=menuitem]"); i++) await wait()
    const svelte = document.body.innerHTML.replace(/<!--[\s\S]*?-->/g, "")
    expect(opened).toEqual([true])
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const anchor = document.querySelector<HTMLElement>("[data-slot=context-menu-anchor]")!
    expect([anchor.style.left, anchor.style.top]).toEqual(["40px", "60px"])
    // The point the menu opens from is on the body in both, before the menu in React and after it in Svelte.
    const parts = (html: string) => {
      const all = shape(html, { ignore: new RegExp(`${IGNORE.source}|^(?:aria-expanded|aria-haspopup|data-state)$`) })
      return [...all.filter((part) => part.slot !== "context-menu-anchor"), ...all.filter((part) => part.slot === "context-menu-anchor")]
    }
    expect(parts(svelte), `Svelte markup:\n${svelte}\nReact markup:\n${react}`).toEqual(parts(react))
    expect(text(svelte)).toBe(text(react))
    destroy()
    document.body.innerHTML = ""
  })

  test("Shift+F10 opens it; a disabled area and a button inside keep the browser's own menu", async () => {
    const opened: boolean[] = []
    const first = await mountSvelte(
      sv(imports, `<ContextMenu onOpenChange={(open) => p.opened.push(open)}><ContextMenuTrigger aria-label="Row"><button>Open</button></ContextMenuTrigger>${content}</ContextMenu>`, `let p = $props()`),
      { opened },
    )
    await wait()
    const trigger = document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!
    const onButton = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    trigger.querySelector("button")!.dispatchEvent(onButton)
    expect(onButton.defaultPrevented).toBe(false)
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }))
    flushSync()
    expect(opened).toEqual([true])
    first.destroy()
    document.body.innerHTML = ""

    const off = await mountSvelte(sv(imports, `<ContextMenu><ContextMenuTrigger disabled>Area</ContextMenuTrigger>${content}</ContextMenu>`))
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    document.querySelector("[data-slot=context-menu-trigger]")!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    off.destroy()
    document.body.innerHTML = ""
  })

  test("a touch held still opens it; one that moves does not", async () => {
    const opened: boolean[] = []
    const { destroy } = await mountSvelte(
      sv(imports, `<ContextMenu longPressDelay={20} onOpenChange={(open) => p.opened.push(open)}><ContextMenuTrigger aria-label="Row">Area</ContextMenuTrigger>${content}</ContextMenu>`, `let p = $props()`),
      { opened },
    )
    const trigger = document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!
    const pointer = (type: string, x: number) => Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 0 }), { pointerType: "touch" })
    trigger.dispatchEvent(pointer("pointerdown", 0))
    trigger.dispatchEvent(pointer("pointermove", 20))
    await wait(40)
    expect(opened).toEqual([])
    trigger.dispatchEvent(pointer("pointerdown", 0))
    await wait(40)
    flushSync()
    expect(opened).toEqual([true])
    destroy()
    document.body.innerHTML = ""
  })
})
