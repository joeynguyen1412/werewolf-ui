import { h } from "vue"
import { IconHome as ReactHome, IconHomeFilled as ReactHomeFilled, IconInbox as ReactInbox, IconUser as ReactUser } from "@tabler/icons-react"
import { IconHome, IconHomeFilled, IconInbox, IconUser } from "@tabler/icons-vue"
import { describe, test } from "vitest"

import { BottomNav as ReactBottomNav, BottomNavItem as ReactBottomNavItem } from "@/registry/werewolf/ui/bottom-nav"
import { BottomNav, BottomNavItem } from "@/registry/werewolf/vue/ui/bottom-nav"
import { expectParity } from "./helpers/parity"

const react = (props: Record<string, unknown> = {}) => (
  <ReactBottomNav {...props}>
    <ReactBottomNavItem href="#home" label="Home" icon={<ReactHome size={24} />} activeIcon={<ReactHomeFilled size={24} />} />
    <ReactBottomNavItem href="#inbox" label="Inbox" icon={<ReactInbox size={24} />} activeIcon={null} count={3} />
    <ReactBottomNavItem href="#me" label="Me" icon={<ReactUser size={24} />} activeIcon={null} dot />
  </ReactBottomNav>
)
const vueSlots = {
  default: () => [
    h(BottomNavItem, { href: "#home", label: "Home" }, { icon: () => h(IconHome, { size: 24 }), "active-icon": () => h(IconHomeFilled, { size: 24 }) }),
    h(BottomNavItem, { href: "#inbox", label: "Inbox", count: 3 }, { icon: () => h(IconInbox, { size: 24 }) }),
    h(BottomNavItem, { href: "#me", label: "Me", dot: true }, { icon: () => h(IconUser, { size: 24 }) }),
  ],
}

describe("BottomNav", () => {
  test.each([
    ["the first item current", { value: "#home" }],
    ["another current item, no labels, thin material", { value: "#inbox", showLabels: false, material: "thin" }],
    ["its own names and a class", { value: "#me", label: "Chính", countLabel: (l: string, c: number) => `${l}: ${c}`, dotLabel: (l: string) => `${l}: mới`, class: "md:block" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(react({ ...rest, className }), BottomNav, props, vueSlots)
  })
})
