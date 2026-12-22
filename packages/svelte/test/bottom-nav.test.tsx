import { IconHome as ReactHome, IconHomeFilled as ReactHomeFilled, IconInbox as ReactInbox, IconUser as ReactUser } from "@tabler/icons-react"
import { describe, test } from "vitest"

import { BottomNav as ReactBottomNav, BottomNavItem as ReactBottomNavItem } from "@/registry/werewolf/ui/bottom-nav"
import { expectParity, sv, ui } from "./helpers/parity"

const react = (props: Record<string, unknown> = {}) => (
  <ReactBottomNav {...props}>
    <ReactBottomNavItem href="#home" label="Home" icon={<ReactHome size={24} />} activeIcon={<ReactHomeFilled size={24} />} />
    <ReactBottomNavItem href="#inbox" label="Inbox" icon={<ReactInbox size={24} />} activeIcon={null} count={3} />
    <ReactBottomNavItem href="#me" label="Me" icon={<ReactUser size={24} />} activeIcon={null} dot />
  </ReactBottomNav>
)

const nav = sv(
  [
    ui("bottom-nav", "BottomNav", "BottomNavItem"),
    `import IconHome from "@tabler/icons-svelte-runes/icons/home"`,
    `import IconHomeFilled from "@tabler/icons-svelte-runes/icons/home-filled"`,
    `import IconInbox from "@tabler/icons-svelte-runes/icons/inbox"`,
    `import IconUser from "@tabler/icons-svelte-runes/icons/user"`,
  ],
  `<BottomNav {...p}>
  <BottomNavItem href="#home" label="Home">
    {#snippet icon()}<IconHome size={24} />{/snippet}
    {#snippet activeIcon()}<IconHomeFilled size={24} />{/snippet}
  </BottomNavItem>
  <BottomNavItem href="#inbox" label="Inbox" count={3}>{#snippet icon()}<IconInbox size={24} />{/snippet}</BottomNavItem>
  <BottomNavItem href="#me" label="Me" dot>{#snippet icon()}<IconUser size={24} />{/snippet}</BottomNavItem>
</BottomNav>`,
  "let p = $props()",
)

describe("BottomNav", () => {
  test.each([
    ["the first item current", { value: "#home" }],
    ["another current item, no labels, thin material", { value: "#inbox", showLabels: false, material: "thin" }],
    ["its own names and a class", { value: "#me", label: "Chính", countLabel: (l: string, c: number) => `${l}: ${c}`, dotLabel: (l: string) => `${l}: mới`, class: "md:block" }],
  ] as const)("%s matches React", async (_, props) => {
    const { class: className, ...rest } = props as Record<string, unknown>
    await expectParity(react({ ...rest, className }), nav, { props })
  })
})
