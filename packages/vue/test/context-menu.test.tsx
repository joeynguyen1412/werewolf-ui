import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconPencil as RPencil } from "@tabler/icons-react"
import { IconPencil as VPencil } from "@tabler/icons-vue"

import * as RC from "@/registry/werewolf/ui/context-menu"
import * as VC from "@/registry/werewolf/vue/ui/context-menu"
import { expectParity } from "./helpers/parity"

const IGNORE = /^(?:tabindex|dir|style|data-aria-hidden|aria-hidden|data-dismissable-layer|data-side|data-align|data-highlighted|data-orientation|aria-controls|aria-labelledby|id|data-reka-menu-content)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false
Element.prototype.releasePointerCapture ||= () => {}

const area = "rounded-container border border-dashed border-border px-lg py-xl"

function content() {
  return h(VC.ContextMenuContent, { "aria-label": "File actions" }, () => [
    h(VC.ContextMenuLabel, null, () => "View"),
    h(VC.ContextMenuCheckboxItem, { checked: true }, () => "Pin to top"),
    h(VC.ContextMenuSeparator),
    h(VC.ContextMenuItem, { shortcut: "F2" }, { "leading-icon": () => h(VPencil, { size: 16 }), default: () => "Rename" }),
    h(VC.ContextMenuItem, { disabled: true }, () => "Duplicate"),
    h(VC.ContextMenuItem, { destructive: true }, () => "Delete"),
  ])
}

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
        VC.ContextMenu,
        {},
        {
          default: () => [
            h(VC.ContextMenuTrigger, { disabled, class: area, "aria-label": "More actions for report.pdf" }, () => h("p", "report.pdf")),
            h(VC.ContextMenuContent, { "aria-label": "File actions" }, () => h(VC.ContextMenuItem, null, () => "Rename")),
          ],
        },
        { ignore: IGNORE },
      )
    })

  test("a right click opens the same menu as React's, at the pointer", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const { shape, text } = await import("./helpers/parity")

    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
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
    const wrapper = mount(VC.ContextMenu, {
      attachTo: document.body,
      props: { "onUpdate:open": (open: boolean) => opened.push(open) },
      slots: {
        default: () => [
          h(VC.ContextMenuTrigger, { class: area, "aria-label": "More actions for report.pdf" }, () => h("p", "report.pdf")),
          content(),
        ],
      },
    })
    await flushPromises()
    const trigger = document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 40, clientY: 60 })
    trigger.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 20))
    const vue = document.body.innerHTML
    expect(opened).toEqual([true])
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const anchor = document.querySelector<HTMLElement>("[data-slot=context-menu-anchor]")!
    expect([anchor.style.left, anchor.style.top]).toEqual(["40px", "60px"])
    // The point the menu opens from is on the body in both, before the menu in React and after it in Vue.
    const parts = (html: string) => {
      const all = shape(html, { ignore: new RegExp(`${IGNORE.source}|^(?:aria-expanded|aria-haspopup|data-state)$`) })
      return [...all.filter((part) => part.slot !== "context-menu-anchor"), ...all.filter((part) => part.slot === "context-menu-anchor")]
    }
    expect(parts(vue), `Vue markup:\n${vue}\nReact markup:\n${react}`).toEqual(parts(react))
    expect(text(vue)).toBe(text(react))
    wrapper.unmount()
    document.body.innerHTML = ""
  })

  test("Shift+F10 opens it; a disabled area and a button inside keep the browser's own menu", async () => {
    const opened: boolean[] = []
    const wrapper = mount(VC.ContextMenu, {
      attachTo: document.body,
      props: { "onUpdate:open": (open: boolean) => opened.push(open) },
      slots: {
        default: () => [
          h(VC.ContextMenuTrigger, { "aria-label": "Row" }, () => h("button", "Open")),
          content(),
        ],
      },
    })
    await flushPromises()
    const trigger = document.querySelector<HTMLElement>("[data-slot=context-menu-trigger]")!
    const onButton = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    trigger.querySelector("button")!.dispatchEvent(onButton)
    expect(onButton.defaultPrevented).toBe(false)
    trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true }))
    await nextTick()
    expect(opened).toEqual([true])
    wrapper.unmount()
    document.body.innerHTML = ""

    const off = mount(VC.ContextMenu, {
      attachTo: document.body,
      slots: { default: () => [h(VC.ContextMenuTrigger, { disabled: true }, () => "Area"), content()] },
    })
    const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true })
    document.querySelector("[data-slot=context-menu-trigger]")!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    off.unmount()
    document.body.innerHTML = ""
  })
})
