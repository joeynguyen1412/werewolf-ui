import { describe, expect, test } from "vitest"
import { h, nextTick } from "vue"
import { flushPromises, mount } from "@vue/test-utils"
import { IconLayoutGrid as RGrid } from "@tabler/icons-react"
import { IconLayoutGrid as VGrid } from "@tabler/icons-vue"

import * as RB from "@/registry/werewolf/ui/button"
import * as RN from "@/registry/werewolf/ui/navbar"
import * as VB from "@/registry/werewolf/vue/ui/button"
import * as VN from "@/registry/werewolf/vue/ui/navbar"
import { expectParity, shape, text } from "./helpers/parity"

// The primitives' own bookkeeping on the submenu and sheet triggers.
const IGNORE = /^(?:aria-controls|data-state|aria-haspopup)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

function vueBar(sticky = false) {
  return {
    default: () => [
      h(VN.NavbarBrand, { href: "#home" }, () => "Acme"),
      h(VN.NavbarLinks, null, () => [
        h(VN.NavbarLink, { href: "#overview" }, () => "Overview"),
        h(VN.NavbarMenu, { label: "Product" }, () => [
          h(VGrid, { size: 16 }),
          h(VN.NavbarLink, { href: "#features" }, () => "Features"),
          h(VN.NavbarLink, { href: "#pricing", active: true }, () => "Pricing"),
        ]),
        h(VN.NavbarLink, { href: "#reports" }, () => "Reports"),
      ]),
      h(VN.NavbarActions, null, () => [h(VB.Button, { variant: "ghost" }, () => "Sign in"), sticky ? null : h(VB.Button, null, () => "Get started")]),
    ],
  }
}

const reactBar = (sticky = false) => (
  <RN.Navbar label="Main" sticky={sticky} className="w-full">
    <RN.NavbarBrand href="#home">Acme</RN.NavbarBrand>
    <RN.NavbarLinks>
      <RN.NavbarLink href="#overview">Overview</RN.NavbarLink>
      <RN.NavbarMenu label="Product">
        <RGrid size={16} />
        <RN.NavbarLink href="#features">Features</RN.NavbarLink>
        <RN.NavbarLink href="#pricing" active>Pricing</RN.NavbarLink>
      </RN.NavbarMenu>
      <RN.NavbarLink href="#reports">Reports</RN.NavbarLink>
    </RN.NavbarLinks>
    <RN.NavbarActions>
      <RB.Button variant="ghost">Sign in</RB.Button>
      {sticky ? null : <RB.Button>Get started</RB.Button>}
    </RN.NavbarActions>
  </RN.Navbar>
)

describe("Navbar", () => {
  for (const sticky of [false, true])
    test(`brand, links, a submenu and actions${sticky ? ", sticky" : ""}`, async () => {
      await expectParity(reactBar(sticky), VN.Navbar, { label: "Main", sticky, class: "w-full" }, vueBar(sticky), { ignore: IGNORE })
    })

  test("a submenu in the row opens in a popover with its links, and Arrow Down focuses the first", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const ignore = new RegExp(`${IGNORE.source}|^(?:aria-expanded|tabindex|data-dismissable-layer|aria-hidden|data-aria-hidden|dir|data-side|data-align|aria-labelledby)$`)
    const submenu = () => {
      const panel = document.querySelector("[data-slot=popover-content]")!
      return { shape: shape(panel.outerHTML, { ignore }), text: text(panel.outerHTML) }
    }

    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    await act(async () => root.render(reactBar()))
    await act(async () => {
      document.querySelector<HTMLElement>("[data-slot=navbar-submenu-trigger]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    })
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)))
    const react = submenu()
    await act(async () => root.unmount())
    document.body.innerHTML = ""

    const wrapper = mount(VN.Navbar, { attachTo: document.body, props: { label: "Main", class: "w-full" }, slots: vueBar() })
    await flushPromises()
    document.querySelector<HTMLElement>("[data-slot=navbar-submenu-trigger]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    for (let waited = 0; waited < 1000 && !document.querySelector("[data-slot=navbar-submenu]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    await flushPromises()
    expect(submenu()).toEqual(react)
    expect(document.activeElement?.textContent).toBe("Features")
    wrapper.unmount()
    document.body.innerHTML = ""
  })

  test("the menu button opens the links in a sheet; a submenu opens in place and a link closes the sheet", async () => {
    const wrapper = mount(VN.Navbar, { attachTo: document.body, props: { label: "Main", menuLabel: "Menu" }, slots: vueBar() })
    await flushPromises()
    document.querySelector<HTMLElement>("[data-slot=navbar-menu] button")!.click()
    await flushPromises()
    for (let waited = 0; waited < 1000 && !document.querySelector("[data-slot=navbar-menu-list]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    const sheet = document.querySelector<HTMLElement>("[data-slot=navbar-menu-list]")!
    expect(sheet).not.toBeNull()
    const trigger = sheet.querySelector<HTMLElement>("[data-slot=navbar-submenu-trigger]")!
    expect(trigger.getAttribute("data-current")).not.toBeNull()
    trigger.click()
    await nextTick()
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const pricing = [...sheet.querySelectorAll<HTMLElement>("[data-slot=navbar-link]")].find((link) => link.textContent === "Pricing")!
    expect(pricing.getAttribute("aria-current")).toBe("page")
    pricing.click()
    await flushPromises()
    for (let waited = 0; waited < 1000 && document.querySelector("[data-slot=navbar-menu-list]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    expect(document.querySelector("[data-slot=navbar-menu-list]")).toBeNull()
    wrapper.unmount()
    document.body.innerHTML = ""
  })
})
