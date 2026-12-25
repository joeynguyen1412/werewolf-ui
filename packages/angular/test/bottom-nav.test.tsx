import { IconHome as ReactHome, IconHomeFilled as ReactHomeFilled, IconInbox as ReactInbox, IconUser as ReactUser } from "@tabler/icons-react"
import { describe, test } from "vitest"

import { BottomNav as ReactBottomNav, BottomNavItem as ReactBottomNavItem } from "@/registry/werewolf/ui/bottom-nav"
import { sameAsReact } from "./helpers/from-react"

const react = (props: Record<string, unknown> = {}) => (
  <ReactBottomNav {...props}>
    <ReactBottomNavItem href="#home" label="Home" icon={<ReactHome size={24} />} activeIcon={<ReactHomeFilled size={24} />} />
    <ReactBottomNavItem href="#inbox" label="Inbox" icon={<ReactInbox size={24} />} activeIcon={null} count={3} />
    <ReactBottomNavItem href="#me" label="Me" icon={<ReactUser size={24} />} activeIcon={null} dot />
  </ReactBottomNav>
)

describe("BottomNav", () => {
  test.each([
    ["the first item current", { value: "#home" }],
    ["another current item, no labels, thin material", { value: "#inbox", showLabels: false, material: "thin" }],
    ["its own names and a class", { value: "#me", label: "Chính", countLabel: (l: string, c: number) => `${l}: ${c}`, dotLabel: (l: string) => `${l}: mới`, class: "md:block" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await sameAsReact(react({ ...rest, className }))
  })
})
