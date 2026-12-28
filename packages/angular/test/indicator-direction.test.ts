import { afterEach, expect, test } from "vitest"

import { BottomNav, BottomNavItem } from "@/registry/werewolf/angular/ui/bottom-nav"
import { $, show, wait } from "./helpers/act"

const LAYOUT = ["offsetLeft", "offsetWidth", "offsetHeight", "offsetParent"] as const
const original = LAYOUT.map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)!] as const)

afterEach(() => {
  for (const [name, descriptor] of original) Object.defineProperty(HTMLElement.prototype, name, descriptor)
  document.body.removeAttribute("dir")
})

// jsdom has no layout: two items of 90px side by side, mirrored in a right-to-left page.
test("the pill follows its item when the direction changes above it", async () => {
  const items = (el: HTMLElement) => [...el.closest("ul")!.querySelectorAll('[data-slot="bottom-nav-item"]')]
  const place = (el: HTMLElement) => (document.body.dir === "rtl" ? items(el).length - 1 - items(el).indexOf(el) : items(el).indexOf(el))
  const isItem = (el: HTMLElement) => el.dataset["slot"] === "bottom-nav-item"
  const layout: Record<(typeof LAYOUT)[number], (el: HTMLElement) => unknown> = {
    offsetLeft: (el) => (isItem(el) ? place(el) * 90 : 0),
    offsetWidth: (el) => (isItem(el) ? 90 : 0),
    offsetHeight: (el) => (isItem(el) ? 44 : 0),
    offsetParent: (el) => el.closest("ul"),
  }
  for (const name of LAYOUT) Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get(this: HTMLElement) { return layout[name](this) } })

  const { host, draw, destroy } = show(
    [BottomNav, BottomNavItem],
    `<ww-bottom-nav value="#home"><ww-bottom-nav-item href="#home" label="Home"><ng-template #icon>Home</ng-template></ww-bottom-nav-item><ww-bottom-nav-item href="#me" label="Me"><ng-template #icon>Me</ng-template></ww-bottom-nav-item></ww-bottom-nav>`,
  )
  document.body.append(host)
  const pill = async () => (await wait(0), draw(), $(host, '[data-slot="bottom-nav-indicator"]').style.translate)

  expect(await pill()).toBe("0px 0px")
  document.body.dir = "rtl"
  expect(await pill()).toBe("90px 0px")
  document.body.removeAttribute("dir")
  expect(await pill()).toBe("0px 0px")
  destroy()
  host.remove()
})
