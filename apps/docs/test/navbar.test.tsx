// @vitest-environment jsdom
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import spec from "../../../components/navbar.spec.json"
import { exampleHandlers, scopeComponents } from "@/lib/example-scope"
import { parseJsx, renderJsx } from "@/lib/jsx-lite"
import { controlsFor, defaultValues, previewCode, previewTree } from "@/lib/previews"
import { bindingsFor, type ComponentSpec } from "@/lib/spec"
import { Navbar, NavbarActions, NavbarBrand, NavbarLink, NavbarLinks } from "@/registry/werewolf/ui/navbar"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const navbarSpec = spec as ComponentSpec

function bar(props: Partial<React.ComponentProps<typeof Navbar>> = {}, onNavigate?: () => void) {
  return (
    <Navbar label="Main" {...props}>
      <NavbarBrand href="#home">Acme</NavbarBrand>
      <NavbarLinks>
        <NavbarLink href="#overview" active>
          <svg aria-hidden="true" />
          Overview
        </NavbarLink>
        <NavbarLink href="#reports" onClick={(event) => { event.preventDefault(); onNavigate?.() }}>Reports</NavbarLink>
      </NavbarLinks>
      <NavbarActions>
        <button type="button">Sign in</button>
      </NavbarActions>
    </Navbar>
  )
}
const dom = (node: React.ReactElement) => {
  const container = document.createElement("div")
  container.innerHTML = renderToStaticMarkup(node)
  return container
}

describe("Navbar", () => {
  let container: HTMLDivElement
  let root: Root
  beforeEach(() => {
    container = document.createElement("div")
    document.body.append(container)
    root = createRoot(container)
  })
  afterEach(async () => {
    await act(async () => root.unmount())
    container.remove()
    document.body.innerHTML = ""
  })

  test("is a named navigation landmark with a list of links and the current page marked", () => {
    const out = dom(bar())
    const nav = out.querySelector("nav")!
    expect(nav.getAttribute("aria-label")).toBe("Main")
    const links = out.querySelectorAll('ul[data-slot="navbar-list"] > li > a')
    expect([...links].map((link) => link.textContent)).toEqual(["Overview", "Reports"])
    expect(links[0].getAttribute("aria-current")).toBe("page")
    expect(links[0].hasAttribute("data-current")).toBe(true)
    expect(links[1].hasAttribute("aria-current")).toBe(false)
    expect(out.querySelector('[data-slot="navbar-brand"]')?.getAttribute("href")).toBe("#home")
  })

  test("the menu button is named and the menu is closed at first", () => {
    const out = dom(bar({ menuLabel: "Trình đơn" }))
    const button = out.querySelector('[data-slot="navbar-menu"] button')!
    expect(button.getAttribute("aria-label")).toBe("Trình đơn")
    expect(button.getAttribute("aria-expanded")).toBe("false")
    expect(out.querySelector('[data-slot="navbar-menu-list"]')).toBeNull()
  })

  test("the menu lists the same links and closes when one is followed", async () => {
    let navigated = 0
    await act(async () => root.render(bar({}, () => (navigated += 1))))
    await act(async () => container.querySelector<HTMLButtonElement>('[data-slot="navbar-menu"] button')!.click())
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("Menu")
    const menuLinks = dialog.querySelectorAll('[data-slot="navbar-menu-list"] a')
    expect([...menuLinks].map((link) => link.textContent)).toEqual(["Overview", "Reports"])
    expect(menuLinks[0].getAttribute("aria-current")).toBe("page")
    await act(async () => (menuLinks[1] as HTMLAnchorElement).click())
    expect(navigated).toBe(1)
    expect(document.querySelector('[data-slot="navbar-menu-list"]')).toBeNull()
  })

  test("asChild renders the link look on a router link", () => {
    const out = dom(
      <Navbar label="Main">
        <NavbarLinks>
          <NavbarLink asChild active>
            <a href="/docs" data-router="">Docs</a>
          </NavbarLink>
        </NavbarLinks>
      </Navbar>
    )
    const link = out.querySelector("[data-router]")!
    expect(link.getAttribute("data-slot")).toBe("navbar-link")
    expect(link.getAttribute("aria-current")).toBe("page")
  })

  test("sticky turns the bar into a sticky glass bar that keeps its line", () => {
    const nav = dom(bar({ sticky: true })).querySelector("nav")!
    for (const name of ["sticky", "top-0", "z-sticky", "material-thin", "border-b"]) expect(nav.classList.contains(name), name).toBe(true)
  })

  test("every token binding in the spec appears as a class on its part", () => {
    const out = dom(bar())
    const slots: Record<string, string> = {
      root: '[data-slot="navbar"]',
      brand: '[data-slot="navbar-brand"]',
      list: '[data-slot="navbar-list"]',
      link: '[data-slot="navbar-link"]',
      icon: '[data-slot="navbar-link"]',
      actions: '[data-slot="navbar-actions"]',
    }
    for (const binding of bindingsFor(navbarSpec, {})) {
      const element = out.querySelector(slots[binding.part])
      expect(element?.classList.contains(binding.className), `${binding.part}.${binding.property} = ${binding.className}`).toBe(true)
    }
  })

  for (const example of spec.examples) {
    test(`renders the ${example.title} example`, () => {
      const out = renderToStaticMarkup(<>{renderJsx(parseJsx(example.code), { components: scopeComponents, values: exampleHandlers })}</>)
      expect(out).toContain('data-slot="navbar"')
      expect(out).not.toContain("undefined")
    })
  }

  test("the preview prints the links once and the actions when on", () => {
    const defaults = defaultValues(controlsFor(navbarSpec))
    const code = previewCode(previewTree(navbarSpec, defaults))
    expect(code.match(/<NavbarLink /g)).toHaveLength(3)
    expect(code).toContain("<NavbarActions>")
    expect(previewCode(previewTree(navbarSpec, { ...defaults, actions: false }))).not.toContain("NavbarActions")
  })
})
