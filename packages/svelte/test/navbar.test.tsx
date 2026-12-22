import { IconLayoutGrid as RGrid } from "@tabler/icons-react"
import { describe, expect, test } from "vitest"
import { flushSync, tick } from "svelte"

import * as RB from "@/registry/werewolf/ui/button"
import * as RN from "@/registry/werewolf/ui/navbar"
import { expectParity, mountSvelte, shape, sv, text, ui } from "./helpers/parity"

// The primitives' own bookkeeping on the submenu and sheet triggers.
const IGNORE = /^(?:aria-controls|data-state|aria-haspopup|aria-expanded|id)$/

Element.prototype.scrollIntoView ||= () => {}
Element.prototype.hasPointerCapture ||= () => false

const imports = [ui("navbar", "Navbar", "NavbarBrand", "NavbarLinks", "NavbarLink", "NavbarMenu", "NavbarActions"), ui("button", "Button"), `import IconLayoutGrid from "@tabler/icons-svelte-runes/icons/layout-grid"`]
const svelteBar = (sticky = false, attrs = `label="Main" class="w-full"`) =>
  sv(
    imports,
    `<Navbar ${attrs} sticky={${sticky}}>
  <NavbarBrand href="#home">Acme</NavbarBrand>
  <NavbarLinks>
    <NavbarLink href="#overview">Overview</NavbarLink>
    <NavbarMenu label="Product">
      {#snippet icon()}<IconLayoutGrid size={16} />{/snippet}
      <NavbarLink href="#features">Features</NavbarLink>
      <NavbarLink href="#pricing" active>Pricing</NavbarLink>
    </NavbarMenu>
    <NavbarLink href="#reports">Reports</NavbarLink>
  </NavbarLinks>
  <NavbarActions><Button variant="ghost">Sign in</Button>{#if !${sticky}}<Button>Get started</Button>{/if}</NavbarActions>
</Navbar>`,
  )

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
      await expectParity(reactBar(sticky), svelteBar(sticky), { ignore: IGNORE })
    })

  test("a submenu in the row opens in a popover with its links, and Arrow Down focuses the first", async () => {
    const { act } = await import("react")
    const { createRoot } = await import("react-dom/client")
    ;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    const ignore = new RegExp(`${IGNORE.source}|^(?:tabindex|data-dismissable-layer|aria-hidden|data-aria-hidden|dir|data-side|data-align|aria-labelledby|style|data-starting-style)$`)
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

    const { destroy } = await mountSvelte(svelteBar())
    document.querySelector<HTMLElement>("[data-slot=navbar-submenu-trigger]")!.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }))
    for (let waited = 0; waited < 1000 && document.activeElement?.textContent !== "Features"; waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    expect(submenu()).toEqual(react)
    expect(document.activeElement?.textContent).toBe("Features")
    destroy()
    document.body.innerHTML = ""
  })

  test("the menu button opens the links in a sheet; a submenu opens in place and a link closes the sheet", async () => {
    const { destroy } = await mountSvelte(svelteBar(false, `label="Main" menuLabel="Menu"`))
    document.querySelector<HTMLElement>("[data-slot=navbar-menu] button")!.click()
    for (let waited = 0; waited < 1000 && !document.querySelector("[data-slot=navbar-menu-list]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    const sheet = document.querySelector<HTMLElement>("[data-slot=navbar-menu-list]")!
    expect(sheet).not.toBeNull()
    const trigger = sheet.querySelector<HTMLElement>("[data-slot=navbar-submenu-trigger]")!
    expect(trigger.getAttribute("data-current")).not.toBeNull()
    trigger.click()
    flushSync()
    await tick()
    expect(trigger.getAttribute("aria-expanded")).toBe("true")
    const pricing = [...sheet.querySelectorAll<HTMLElement>("[data-slot=navbar-link]")].find((link) => link.textContent === "Pricing")!
    expect(pricing.getAttribute("aria-current")).toBe("page")
    pricing.click()
    for (let waited = 0; waited < 1000 && document.querySelector("[data-slot=navbar-menu-list]"); waited += 10) await new Promise((resolve) => setTimeout(resolve, 10))
    expect(document.querySelector("[data-slot=navbar-menu-list]")).toBeNull()
    destroy()
    document.body.innerHTML = ""
  })
})
